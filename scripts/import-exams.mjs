#!/usr/bin/env node
/**
 * 从公开开源高考题库 OpenLMLab/GAOKAO-Bench 拉取数学选择题，
 * 解析题干、A/B/C/D 选项、答案与官方详解，按知识点粗分类并写入 content/exams/gaokao-bench.json。
 *
 * 用法：
 *   node scripts/import-exams.mjs              # 默认导入 >= 2020 年（约 40-70 题）
 *   node scripts/import-exams.mjs --since 2022 # 只导入 >= 2022 年
 *   node scripts/import-exams.mjs --since 2010 # 全量导入 2010-2022
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'

const args = process.argv.slice(2)
const sinceIdx = args.indexOf('--since')
const sinceYear = sinceIdx >= 0 ? Number(args[sinceIdx + 1]) || 2020 : 2020

const SOURCES = [
  {
    name: 'GAOKAO-Bench Math I',
    url: 'https://raw.githubusercontent.com/OpenLMLab/GAOKAO-Bench/main/Data/Objective_Questions/2010-2022_Math_I_MCQs.json',
    paperHint: 'Math I',
  },
  {
    name: 'GAOKAO-Bench Math II',
    url: 'https://raw.githubusercontent.com/OpenLMLab/GAOKAO-Bench/main/Data/Objective_Questions/2010-2022_Math_II_MCQs.json',
    paperHint: 'Math II',
  },
]

function fixOcr(text) {
  return String(text || '')
    .replace(/\\partial_\{[a-zA-Z]\}/g, '\\complement_U')
    .replace(/\\mathrm\{C\}_U/g, '\\complement_U')
    .replace(/\r\n/g, '\n')
    .trim()
}

function classifyTopic(text) {
  const s = String(text)
  if (/集合|交集|并集|补集|子集|充分|必要|命题|量词/.test(s)) return 'sets-logic'
  if (/椭圆|双曲线|抛物线|离心率|焦点|准线|渐近线/.test(s)) return 'conics'
  if (/直线|圆的方程|圆心|切线/.test(s) && !/导数|切线方程/.test(s)) return 'conics'
  if (/导数|极值|切线|单调/.test(s) && /f'|导/.test(s)) return 'derivative'
  if (/sin|cos|tan|三角形|正弦|余弦|角/.test(s)) return 'trig'
  if (/数列|等差|等比|前\s*n\s*项/.test(s)) return 'sequence'
  if (/向量|复数|虚部|共轭/.test(s)) return 'vector-complex'
  if (/三棱|四棱|正方体|球|面面|线面|二面角|体积|表面积/.test(s)) return 'solid-geo'
  if (/概率|分布|均值|方差|期望|抽样|统计|排列|组合/.test(s)) return 'prob-stat'
  return 'functions'
}

function parseQuestion(raw) {
  const text = fixOcr(raw)
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean)
  const optStart = lines.findIndex(l => /^A[.、．\s]/.test(l))
  if (optStart < 1) return null
  const prompt = lines.slice(0, optStart).join(' ').replace(/^\d+[.、．]\s*/, '').trim()
  const opts = []
  const letters = ['A', 'B', 'C', 'D']
  let current = -1
  for (const line of lines.slice(optStart)) {
    const m = line.match(/^([ABCD])[.、．]\s*(.*)$/)
    if (m) {
      current = letters.indexOf(m[1])
      opts[current] = m[2].trim()
    } else if (current >= 0) {
      opts[current] = (opts[current] + ' ' + line).trim()
    }
  }
  if (opts.length !== 4 || opts.some(o => !o)) return null
  return { prompt, options: opts }
}

function normalizeAnswer(ansArr) {
  const letters = ['A', 'B', 'C', 'D']
  const list = Array.isArray(ansArr) ? ansArr : [ansArr]
  const indices = list
    .map(a => letters.indexOf(String(a).trim().toUpperCase()))
    .filter(i => i >= 0)
  return [...new Set(indices)].sort((a, b) => a - b)
}

async function fetchJson(url) {
  try {
    const raw = execFileSync('curl.exe', ['-fsSL', '--max-time', '20', url], { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 })
    return JSON.parse(raw)
  } catch {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
    return res.json()
  }
}

async function main() {
  const items = []
  const stats = { fetched: 0, parsed: 0, skipped: 0, byTopic: {}, byYear: {} }

  for (const src of SOURCES) {
    console.log(`Fetching ${src.name} ...`)
    const data = await fetchJson(src.url)
    const rows = data.example || data
    for (const row of rows) {
      const year = Number(row.year)
      if (!Number.isFinite(year) || year < sinceYear) continue
      stats.fetched++
      const parsed = parseQuestion(row.question)
      const answer = normalizeAnswer(row.answer)
      if (!parsed || answer.length === 0) {
        stats.skipped++
        continue
      }
      const topic = classifyTopic(parsed.prompt)
      const region = String(row.category || src.paperHint).replace(/[（）()]/g, '').trim() || src.paperHint
      const analysis = fixOcr(row.analysis || '')
      const id = `gkb-${src.paperHint.toLowerCase().replace(/\s+/g, '')}-${year}-${row.index}`
      items.push({
        id,
        year,
        region,
        sourceType: 'gaokao',
        sourceRepo: 'OpenLMLab/GAOKAO-Bench',
        topic,
        label: `${year} ${region}`,
        level: answer.length > 1 ? 'L3' : (topic === 'sets-logic' || topic === 'vector-complex' ? 'L1' : 'L2'),
        prompt: parsed.prompt,
        options: parsed.options,
        answer,
        steps: analysis ? analysis.split(/\n+/).map(s => s.trim()).filter(Boolean) : [],
        conclusion: `原题参考答案：${answer.map(i => ['A', 'B', 'C', 'D'][i]).join('')}（来源：OpenLMLab/GAOKAO-Bench，未逐题人工复核 OCR）`,
      })
      stats.parsed++
      stats.byTopic[topic] = (stats.byTopic[topic] || 0) + 1
      stats.byYear[year] = (stats.byYear[year] || 0) + 1
    }
  }

  const outDir = resolve('content/exams')
  await mkdir(outDir, { recursive: true })
  const outFile = resolve(outDir, 'gaokao-bench.json')
  const payload = {
    source: 'OpenLMLab/GAOKAO-Bench',
    sinceYear,
    generatedAt: new Date().toISOString(),
    total: items.length,
    byTopic: stats.byTopic,
    byYear: stats.byYear,
    items,
  }
  await writeFile(outFile, JSON.stringify(payload, null, 2) + '\n', 'utf8')
  console.log(`Done! fetched=${stats.fetched}, parsed=${stats.parsed}, skipped=${stats.skipped}`)
  console.log('byYear:', stats.byYear)
  console.log('byTopic:', stats.byTopic)
  console.log('Saved to:', outFile)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
