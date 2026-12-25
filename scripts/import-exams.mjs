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
const subjectIdx = args.indexOf('--subject')
const subject = subjectIdx >= 0 ? String(args[subjectIdx + 1] || 'math').toLowerCase() : 'math'
const sinceIdx = args.indexOf('--since')
const sinceYear = sinceIdx >= 0 ? Number(args[sinceIdx + 1]) || (subject === 'physics' ? 2010 : 2020) : (subject === 'physics' ? 2010 : 2020)

const MATH_SOURCES = [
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

const PHYSICS_SOURCES = [
  {
    name: 'GAOKAO-Bench Physics',
    url: 'https://raw.githubusercontent.com/OpenLMLab/GAOKAO-Bench/main/Data/Objective_Questions/2010-2022_Physics_MCQs.json',
    paperHint: 'Physics',
  },
]

const SOURCES = subject === 'physics' ? PHYSICS_SOURCES : MATH_SOURCES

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

function classifyPhysics(text) {
  const s = String(text)
  if (/光电|能级|原子核|核反应|半衰期|衰变|裂变|聚变|氢原子|波粒二象|爱因斯坦|α|β|γ|德布罗意|光子/.test(s)) return 'phy-thermo-modern'
  if (/分子|理想气体|热力学|内能|熵|压强|等温|等压|等容|布朗运动/.test(s)) return 'phy-thermo-modern'
  if (/感应|磁通|法拉第|楞次|变压器|交流电|交变电流|自感|涡流|电动势.*磁/.test(s)) return 'phy-magnetic'
  if (/磁场|洛伦兹|安培力|磁感应强度|回旋加速|速度选择|质谱仪/.test(s)) return 'phy-magnetic'
  if (/电场|电势|电容|电阻|电源|电路|电流表|电压表|伏安|欧姆|电动势|电功/.test(s)) return 'phy-electric'
  if (/机械波|简谐|振动|单摆|折射|全反射|干涉|衍射|光波|频率.*波|波长/.test(s)) return 'phy-waves'
  if (/动量|冲量|碰撞|反冲|动能定理|机械能|功率|机车|做功|弹性势能|重力势能/.test(s)) return 'phy-conservation'
  if (/卫星|万有引力|开普勒|宇宙速度|轨道|圆周|向心力|平抛|抛体|角速度|周期.*转/.test(s)) return 'phy-curvilinear'
  if (/摩擦|弹力|弹簧|牛顿|平衡|斜面|轻绳|轻杆|超重|失重|加速度.*力|力.*加速度/.test(s)) return 'phy-dynamics'
  return 'phy-kinematics'
}

const FIG_RE = /如图|图甲|图乙|图所示|下图|图中/

function parseQuestion(raw) {
  const text = fixOcr(raw)
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean)
  const optStart = lines.findIndex(l => /^A[.、．\s]/.test(l))
  if (optStart < 1) return null
  const prompt = lines.slice(0, optStart).join(' ').replace(/^\d+[.、．]\s*/, '').trim()
  const opts = []
  const letters = ['A', 'B', 'C', 'D']
  const optBlock = lines.slice(optStart).join('\n')
  if (!/^B[.、．]/m.test(optBlock) && /B[.、．]/.test(optBlock)) {
    const parts = optBlock.split(/(?=[ABCD][.、．]\s*)/).map(p => p.trim()).filter(Boolean)
    for (const part of parts) {
      const m = part.match(/^([ABCD])[.、．]\s*(.*)$/s)
      if (m) opts[letters.indexOf(m[1])] = m[2].replace(/\s+/g, ' ').trim()
    }
  } else {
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
      if (subject === 'physics' && (FIG_RE.test(parsed.prompt) || parsed.options.some(o => FIG_RE.test(o)))) {
        stats.skipped++
        continue
      }
      const topic = subject === 'physics'
        ? classifyPhysics(parsed.prompt + ' ' + parsed.options.join(' '))
        : classifyTopic(parsed.prompt)
      const region = String(row.category || src.paperHint).replace(/[（）()]/g, '').trim() || src.paperHint
      const analysis = fixOcr(row.analysis || '')
      const id = subject === 'physics'
        ? `gkb-physics-${year}-${row.index}`
        : `gkb-${src.paperHint.toLowerCase().replace(/\s+/g, '')}-${year}-${row.index}`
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
  const outName = subject === 'physics' ? 'gaokao-bench-physics.json' : 'gaokao-bench.json'
  const outFile = resolve(outDir, outName)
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
