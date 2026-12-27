import fs from 'node:fs'
import path from 'node:path'
import katex from 'katex'

const ROOT = process.cwd()
const KDIR = path.join(ROOT, 'content', 'knowledge')
const EDIR = path.join(ROOT, 'content', 'exams')

const katexErrs = []
const unmatchedDollar = []
const mdHits = []
const parenDelim = []
const htmlTags = []
const dollarInTitles = []
const displayMathInText = []

const reMath = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g
const reMd = /(\*\*[^*\n]+\*\*|__[^_\n]+__|`[^`\n]+`|^#{1,4}\s.{0,24})/m
const reParen = /\\\(|\\\)|\\\[|\\\]/
const reHtml = /<(br|sub|sup|b|i|em|strong)\b/i

function checkString(str, loc) {
  if (typeof str !== 'string') return
  if (str.includes('$$')) displayMathInText.push(loc)
  reMath.lastIndex = 0
  let m
  while ((m = reMath.exec(str))) {
    const expr = (m[1] ?? m[2] ?? '').trim()
    try {
      katex.renderToString(expr, { throwOnError: true, strict: false })
    } catch (err) {
      katexErrs.push(`${loc} => ${expr.slice(0, 60)} :: ${String(err.message).slice(0, 80)}`)
    }
  }
  const plain = str.replace(reMath, '').replace(/\\\$/g, '')
  if (plain.includes('$')) {
    unmatchedDollar.push(`${loc} => ${plain.slice(0, 80)}`)
  }
  const mdm = plain.match(reMd)
  if (mdm) mdHits.push(`${loc} => ${mdm[0]}`)
  if (reParen.test(plain)) parenDelim.push(`${loc} => ${plain.match(reParen)[0]}`)
  const hm = plain.match(reHtml)
  if (hm) htmlTags.push(`${loc} => ${hm[0]}`)
}

function walk(obj, loc, isFormulaArr = false) {
  if (typeof obj === 'string') {
    if (isFormulaArr) {
      try {
        katex.renderToString(obj, { throwOnError: true, strict: false })
      } catch (err) {
        katexErrs.push(`${loc}[F] => ${obj.slice(0, 60)} :: ${String(err.message).slice(0, 80)}`)
      }
    } else {
      checkString(obj, loc)
    }
    return
  }
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => walk(item, `${loc}[${idx}]`, isFormulaArr))
    return
  }
  if (obj && typeof obj === 'object') {
    for (const [key, val] of Object.entries(obj)) {
      if (['id', 'lessonId', 'subject', 'errorTags', 'labMode', 'sourceRepo', 'topic'].includes(key)) continue
      walk(val, `${loc}.${key}`, key === 'formulas')
    }
  }
}

for (const subj of ['math', 'physics', 'chemistry', 'biology']) {
  const sdir = path.join(KDIR, subj)
  for (const mod of fs.readdirSync(sdir).sort()) {
    const file = path.join(sdir, mod, 'cards.json')
    if (!fs.existsSync(file)) continue
    const cards = JSON.parse(fs.readFileSync(file, 'utf8'))
    for (const card of cards) {
      const base = `${subj}/${mod}/${card.lessonId}`
      if (card.title?.includes('$')) dollarInTitles.push(`${base}.title: ${card.title}`)
      ;(card.sections || []).forEach((sec, idx) => {
        if (sec.title?.includes('$')) dollarInTitles.push(`${base}.sections[${idx}].title: ${sec.title}`)
      })
      walk(card, base, false)
    }
  }
}

for (const file of fs.readdirSync(EDIR).sort()) {
  if (!file.endsWith('.json')) continue
  const data = JSON.parse(fs.readFileSync(path.join(EDIR, file), 'utf8'))
  ;(data.items || []).forEach((item) => walk(item, `${file}/${item.id}`, false))
}

console.log(`KATEX_ERRORS=${katexErrs.length}`)
katexErrs.slice(0, 30).forEach((x) => console.log('  KATEX:', x))
console.log(`UNMATCHED_DOLLAR=${unmatchedDollar.length}`)
unmatchedDollar.slice(0, 20).forEach((x) => console.log('  DOLLAR:', x))
console.log(`DISPLAY_MATH_IN_TEXT=${displayMathInText.length}`)
displayMathInText.slice(0, 15).forEach((x) => console.log('  DISPLAY:', x))
console.log(`MARKDOWN_HITS=${mdHits.length}`)
mdHits.slice(0, 30).forEach((x) => console.log('  MD:', x))
console.log(`PAREN_DELIM=${parenDelim.length}`)
parenDelim.slice(0, 15).forEach((x) => console.log('  PAREN:', x))
console.log(`HTML_TAGS=${htmlTags.length}`)
htmlTags.slice(0, 15).forEach((x) => console.log('  HTML:', x))
console.log(`DOLLAR_IN_TITLES=${dollarInTitles.length}`)
dollarInTitles.slice(0, 25).forEach((x) => console.log('  TITLE:', x))

if (katexErrs.length || unmatchedDollar.length || mdHits.length || parenDelim.length) {
  process.exitCode = 1
}
