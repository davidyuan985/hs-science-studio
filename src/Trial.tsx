import {aliases,firstQuestions,groups,paths,mods} from './catalogData'
import {BackupPanel} from './BackupPanel'
import {CatalogPicker} from './CatalogPicker'
import {storage} from './storage'
import {Text} from './ui'
import {useEffect,useMemo,useState} from 'react'
import {ChevronRight,ArrowLeft,BookOpen,ListTree,Sun,Moon} from 'lucide-react'
import {Normal} from './Normal'
import {sample} from './sample'
import apache from '../research/reuse/gaoshu/LICENSE?raw'
import mit from '../research/reuse/math-viz-demos/LICENSE?raw'
import three from '../node_modules/three/LICENSE?raw'
import './trial.css'

import {Focus,bands as titles} from './Focus'
import {units} from './units'
import {ReadPrompt} from './ReadPrompt'
import {PaperCheck} from './PaperCheck'
import {Foundation,badge,due,title} from './Foundation'
import {foundations} from './foundations'
import {ExamWalkthrough} from './ExamWalkthrough'
import {Live,type Model} from './Live'
import {Enlarge} from './Visual'
import {stageHints} from './mascotConfig'
import {MascotCard} from './Mascot'
import {SUBJECTS} from './platform/subjects'
import {BRAND} from './platform/brand'
import {buildModulesFor} from './platform/modules'
import {SUBJECT_HOTKEYS,SUBJECT_ROUTES} from './platform/subjectCatalog'
import type {LabSnapshot,SubjectId} from './platform/schema'
import {renderLabSlot} from './labs/registry'
import {markCardRead} from './adaptive/cardRead'
import {getImportedExamsByModule,getImportedBankMeta} from './platform/examBank'
import {OutlineDrawer} from './components/OutlineDrawer'
import {HomeDashboard} from './components/HomeDashboard'
import {courseUrl} from './navigation'
import {getEffectiveTier,readProfile} from './adaptive/profile'
import {ProfilePanel} from './adaptive/ProfilePanel'
import {CompanionPanel} from './companion/CompanionPanel'
import {getKnowledgeByLesson,knowledgeCards} from './platform/knowledge'
import {LessonArticle} from './components/LessonArticle'
import {ExamPractice} from './components/ExamPractice'
function Chapter({link}:{link:(id:string)=>void}){
 const [i,go]=useState(()=>{try{return Math.min(10,Math.max(0,Number(storage.getItem('normal-step'))||0))}catch{return 0}})
 const step=sample.steps[i]
 const move=(k:number)=>{go(k);try{storage.setItem('normal-step',String(k))}catch{}window.scrollTo(0,0)}
 return <><div className="pathway">{['旗杆','反例','折纸','判定','找线','辅助线','真题','推理','证明','迁移','独立写'].map((s,j)=><button key={s} aria-pressed={j===i} onClick={()=>move(j)}>{s}</button>)}</div>
 <div className="leaf" key={i}><small>{i===6?sample.exam:sample.book} · {i+1}/11</small><h2>{step?.[0]||'不看图试想 · 可视化核对'}</h2><p>{step?.[1]||sample.ask}</p>
 {step?<Enlarge><Normal i={i}/></Enlarge>:<ExamWalkthrough id="normal" exam={sample.exam} ask={sample.ask} steps={['① PA⊥底面 ABCD，AB 在底面内 ⇒ PA⊥AB。','② 已知 AD⊥AB，且 PA 与 AD 在平面 PAD 内交于点 A ⇒ AB⊥平面 PAD。','③ AB 在平面 PAB 内 ⇒ 平面 PAB⊥平面 PAD。']} result={sample.answer} visual={<Normal i={6}/>} summaryText="核对证明的三个环节（含可视化原题图解）"/>}
 {i===10&&<ReadPrompt id="normal"/>}{i===10&&<PaperCheck id="normal" link={link}/>}
 {i===0&&<details><summary>为什么也能说它垂直于不过杆脚的线？</summary><p>在地面上过 B 画一条与那条线平行的直线。平移没有改变方向，比较方向时仍然是直角。线面垂直说的是平面内所有方向。</p></details>}
 {i===3&&<details><summary>为什么两个方向足够？</summary><p>把两条相交线看成地面上的两条坐标轴，可以斜着交。地面上任意位移都能分成沿这两条轴走的两段。每一段沿杆方向的投影都是零，加在一起仍为零。如果两轴平行，就不能拼出另一个方向。</p></details>}
 {i===9&&<details><summary>核对迁移思路</summary><p>BD 在平面 A₁BD 内，而前面已证明 BD⊥平面 ACC₁A₁，所以两面垂直。</p></details>}
 </div><div className="turns"><button onClick={()=>move(Math.max(0,i-1))} disabled={!i}>上一步</button><button onClick={()=>move(i===10?0:i+1)}>{i===10?'重新观察':'下一步'}</button></div></>
}
type Link={id:string;title:string;tip:string;status:string;url:string}
export function Trial({list,Mark}:{list:Link[];Mark:()=>React.JSX.Element}){
 const [subject,setSubject]=useState<SubjectId>(()=>{try{const saved=localStorage.getItem('ui-subject') as SubjectId|null;if(saved&&SUBJECTS[saved]?.enabled)return saved}catch{}return 'math'})
 const [at,select]=useState(()=>{try{const n=Number(storage.getItem('trial-stage'))||0;return Math.min(Math.max(0,n),groups.length-1)}catch{return 0}})
 const [active,open]=useState('')
 const [labSnapshot,setLabSnapshot]=useState<LabSnapshot|undefined>()
 useEffect(()=>{setLabSnapshot(undefined)},[active])
 const [selectedModuleId,setSelectedModuleId]=useState<string|null>(null)
 const [outline,openOutline]=useState(false)
 const [theme,setTheme]=useState<'dark'|'light'>(()=>{try{const t=localStorage.getItem('ui-theme');return t==='light'||t==='dark'?t:'dark'}catch{return 'dark'}})
 useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('ui-theme',theme)}catch{}},[theme])
 useEffect(()=>{try{localStorage.setItem('ui-subject',subject)}catch{}},[subject])
 const changeSubject=(next:SubjectId)=>{if(!SUBJECTS[next]?.enabled)return;setSubject(next);setSelectedModuleId(null);open('');setQuery('')}
 const toggleTheme=()=>setTheme(t=>t==='dark'?'light':'dark')
 const modules=useMemo(()=>buildModulesFor(subject),[active,selectedModuleId,subject])
 const importedBank=useMemo(()=>selectedModuleId?getImportedExamsByModule(selectedModuleId):[],[selectedModuleId])
 const importedMeta=useMemo(()=>getImportedBankMeta(subject),[subject])
 const todayLabel=useMemo(()=>{try{return new Date().toLocaleDateString('zh-CN',{month:'long',day:'numeric'})}catch{return ''}},[])
 const [query,setQuery]=useState('')
 const [filter,apply]=useState(0)
 const [pathIndex,setPath]=useState(()=>{try{return Number(storage.getItem('lesson-path-'+at)??-1)}catch{return -1}})
 useEffect(()=>{try{storage.setItem('lesson-path-'+at,String(pathIndex))}catch{}},[at,pathIndex])
 const path=paths[at]?.[pathIndex]
 const shown:[string,string[]][]=path?[[path[0],path[2]]]:groups[at]
 const submenu=path?.[2].indexOf(active)??-1
 const [last,remember]=useState(()=>{try{return storage.getItem('foundation-last')||''}catch{return ''}})
 const current=groups[at].flatMap(([,ids])=>ids)
 const pick=path?(path[2].includes(last)?last:path[2][0]):current.includes(last)?last:['dataTable','parallel','cosine','area','speed'][at]
 const matches=(id:string)=>!filter||(filter===1?firstQuestions.includes(id):due(id))
 const count=current.filter(due).length
 const choose=(n:number,id='')=>{if(at!==n){apply(0);setPath(-1)}
 select(n);open(id);if(id)remember(id);try{if(id)storage.setItem('foundation-last',id);storage.setItem('trial-stage',String(n))}catch{}window.scrollTo(0,0)}
 const m=mods[active]
 const modCard=m?getKnowledgeByLesson(active):undefined
 useEffect(()=>{
  if(active&&!foundations[active]&&active!=='normal'&&!units[active]&&!mods[active]&&getKnowledgeByLesson(active)){
   markCardRead(active)
  }
 },[active])
 const link=(id:string)=>{
 const n=groups.findIndex(g=>g.some(([,ids])=>ids.includes(id)))
 if(n<0){
  const card=getKnowledgeByLesson(id)
  if(card){if(SUBJECTS[card.subject]?.enabled)setSubject(card.subject);choose(at,id)}
  return
 }
 const old=list.find(l=>l.id===id)
 if(old&&!getKnowledgeByLesson(id)?.sections?.length){choose(n);location.href=old.url}else choose(n,id)
 }
 // 「全书总目录」收录全书课时，可能点到当前档位之外：能切档位就切，否则按 URL 直接进入
 const jump=(id:string)=>{
 if(groups.some(g=>g.some(([,ids])=>ids.includes(id)))){link(id);return}
 const card=getKnowledgeByLesson(id)
 if(card){if(SUBJECTS[card.subject]?.enabled)setSubject(card.subject);choose(at,id);return}
 const old=list.find(l=>l.id===id)
 if(old){location.href=old.url;return}
 try{storage.setItem('foundation-last',id)}catch{}
 location.href=courseUrl(id)
 }
 const qClean=query.trim().toLowerCase()
 const hits=qClean?(subject==='math'?(()=>{
  const groupIds=new Set(groups.flatMap(secList=>secList.flatMap(([,ids])=>ids)))
  const groupHits=groups.flatMap((secList,stage)=>secList.flatMap(([sec,ids])=>ids.map(id=>{
   const old=list.find(l=>l.id===id),t=mods[id],u=foundations[id]||units[id]
   const name=t?.[0]||old?.title||u?.name||sample.name
   const sub=t?.[1]||old?.tip||u?.aim||sample.exam
   const hay=[name,sub,sec,u?.exam||'',u?.book||'',aliases[id]||''].join(' ').toLowerCase()
   const ok=qClean.split(/\s+/).every(tok=>tok==='指数对数'?(hay.includes('指数')||hay.includes('对数')):hay.includes(tok))
   return ok?{id,stage,name,sub,moduleTitle:modules.find(mod=>mod.lessons.some(l=>l.id===id))?.title||'数学'}:null
  }).filter(Boolean) as {id:string;stage:number;name:string;sub:string;moduleTitle:string}[]))
  const extraCardHits=knowledgeCards
   .filter(card=>card.subject==='math'&&!groupIds.has(card.lessonId))
   .map(card=>{
    const hay=[card.title,card.chapter,card.module,card.intuition,(card.formulas||[]).join(' ')].join(' ').toLowerCase()
    const ok=qClean.split(/\s+/).every(tok=>tok==='指数对数'?(hay.includes('指数')||hay.includes('对数')):hay.includes(tok))
    return ok?{id:card.lessonId,stage:card.stage,name:card.title,sub:card.chapter,moduleTitle:modules.find(mod=>mod.lessons.some(l=>l.id===card.lessonId))?.title||card.module}:null
   }).filter(Boolean) as {id:string;stage:number;name:string;sub:string;moduleTitle:string}[]
  return [...groupHits,...extraCardHits]
 })():knowledgeCards
  .filter(card=>card.subject===subject)
  .map(card=>{
   const hay=[card.title,card.chapter,card.module,card.intuition,(card.formulas||[]).join(' ')].join(' ').toLowerCase()
   const ok=qClean.split(/\s+/).every(tok=>hay.includes(tok))
   return ok?{id:card.lessonId,stage:card.stage,name:card.title,sub:card.chapter,moduleTitle:card.module}:null
  }).filter(Boolean) as {id:string;stage:number;name:string;sub:string;moduleTitle:string}[]):[]
 return <div className="trial"><header><div className="top wrap"><div className="brand" onClick={()=>{choose(at);setSelectedModuleId(null)}} style={{cursor:'pointer'}}><Mark/>{BRAND.name}</div>{active?<button onClick={()=>choose(at)}><ArrowLeft size={16}/>返回模块</button>:<small>{todayLabel||BRAND.subtitle}</small>}<button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={theme==='dark'?'切换到亮色主题':'切换到暗色主题'} title={theme==='dark'?'切换到亮色主题':'切换到暗色主题'}>{theme==='dark'?<Sun size={17}/>:<Moon size={17}/>}</button><button type="button" className="outline-open" onClick={()=>openOutline(true)} aria-haspopup="dialog"><ListTree size={17}/>全书总目录</button></div></header>
 <main>{foundations[active]?<Foundation key={active} id={active} link={link} exit={()=>choose(at)}/>:active==='normal'?<Chapter link={link}/>:units[active]&&!m?<Focus key={active} id={active} link={link} lab={active==='area'?<Live id="area"/>:null}/>:m?<article className="leaf"><small>{m[2]}</small><h1>{m[0]}</h1><p>{m[3]}</p><Enlarge><Live id={active as Model}/></Enlarge>{modCard?.sections?.length?<LessonArticle card={modCard} renderLab={()=>modCard.labMode?renderLabSlot(modCard,setLabSnapshot):null}/>:null}<ExamWalkthrough id={active} exam={m[2]} ask={m[3]} steps={[m[4]]} result="可结合上方互动图重新拖动验证每一步条件。" summaryText="回到高考 · 可视化原题讲解"/>{modCard?.examItems?.length?<ExamPractice items={modCard.examItems}/>:null}{active==='ellipse'&&<button className="jump" onClick={()=>link('focus26')}>2026 首问 · 自己写方程 →</button>}{active==='wave'&&<button className="jump" onClick={()=>link('trig')}>← 回看特殊角</button>}{active==='wave'&&<button className="jump" onClick={()=>link('even')}>进阶 · 根据对称性找相位 →</button>}<button onClick={()=>choose(at)}>返回目录</button></article>:active&&getKnowledgeByLesson(active)?(()=>{const card=getKnowledgeByLesson(active)!;const old=list.find(l=>l.id===active);const hasLabBlock=card.sections?.some(s=>s.kind==='lab');return <article className="leaf"><small>{(card.levels??['L1','L2','L3']).join(' / ')}　·　{card.chapter}</small><h1><Text text={card.title}/></h1><p><Text text={card.intuition}/></p>{card.labMode&&!hasLabBlock&&renderLabSlot(card,setLabSnapshot)}{card.sections?.length?<LessonArticle card={card} renderLab={()=>renderLabSlot(card,setLabSnapshot)}/>:null}{card.examItems?.length?<ExamPractice items={card.examItems}/>:null}{old&&<a className="jump" href={old.url}>打开互动图像旧版页 →</a>}<button onClick={()=>choose(at)}>返回目录</button></article>})():<>
 <HomeDashboard
  subject={subject}
  onSubjectChange={changeSubject}
  route={SUBJECT_ROUTES[subject]}
  modules={modules}
  selectedModuleId={selectedModuleId}
  onSelectModule={setSelectedModuleId}
  onOpenLesson={jump}
  onOpenOutline={()=>openOutline(true)}
  searchQuery={query}
  onSearchChange={setQuery}
  hotKeys={SUBJECT_HOTKEYS[subject]}
  searchHits={hits.slice(0,12).map(h=>({id:h.id,name:h.name,sub:h.sub,moduleTitle:h.moduleTitle}))}
 />
 {selectedModuleId&&importedBank.length>0&&<details className="hd-bank-panel">
  <summary>{subject==='math'?`历年高考真题库 · ${importedMeta.source}（本模块 ${importedBank.length} 题 · ${importedMeta.sinceYear}–2022）`:`历年高考${SUBJECTS[subject].shortName}真题库 · ${importedMeta.source}（本模块 ${importedBank.length} 题 · ${importedMeta.sinceYear}–2022，已过滤含图题）`}</summary>
  <ExamPractice items={importedBank} title={`历年高考真题库 · ${importedBank.length} 题（来源：${importedMeta.source}）`}/>
 </details>}
 <p className="note hd-foot-note">{subject==='math'?`精选 2022—2025 真题与江浙粤模拟改编题；另已通过脚本导入 ${importedMeta.source}（2020–2022 共 ${importedMeta.total} 题）。按「知识模块 × L1/L2/L3 深度」学习，允许随时看解析；仅未看解析独立答对计为「已过关」。`:`精选人教版 2019 自编练习；另导入 ${importedMeta.source} ${SUBJECTS[subject].shortName}客观题 ${importedMeta.total} 题（${importedMeta.sinceYear}–2022，已过滤含图题）。按「知识模块 × L1/L2/L3 深度」学习，允许随时看解析；仅未看解析独立答对计为「已过关」。`}</p>
 <ProfilePanel onJump={link}/>
 <BackupPanel/>
 <details className="hd-meta-details"><summary>高中多学科知识体系路线（数学、物理、化学、生物已全部开放）</summary><div style={{display:'grid',gap:6,marginTop:6}}>{Object.values(SUBJECTS).map(s=><div key={s.id} style={{fontSize:'0.84rem',padding:'6px 8px',borderRadius:8,background:s.enabled?'rgba(22,107,86,.14)':'rgba(125,133,144,.12)'}}><strong>{s.name}</strong> · {s.statusText}<br/><small>{s.description}</small></div>)}</div></details>
 <details className="hd-meta-details"><summary>模型来源与开源许可</summary><p>正弦定理、椭圆、割线和二面角取自 qzp001 的不变量动态模型实验室（gitcode.com/qzp001/gaoshu，8acf7a1，代码 Apache 2.0，文档 CC BY 4.0，creativecommons.org/licenses/by/4.0/）。正弦曲线来自一知未来 math-viz-demos（2c3a88d）。已调整手机排版、导航、说明和拖动轨迹。立体几何样章用 Three.js 投影。教学文字与教材例图对应，非教材原文。</p><pre>{apache+'\n'+mit+'\n'+three}</pre></details></>}
 {!foundations[active]&&<CompanionPanel context={{lessonId:active||undefined,lessonTitle:m?.[0]||getKnowledgeByLesson(active)?.title||(active?title(active):`${SUBJECTS[subject].shortName}课程目录`),tier:getEffectiveTier(readProfile(),at),labSnapshot}} onJumpLesson={link}/>}
 {active&&path&&submenu>=0&&<div className="routebox routed"><small>{path[0]} · 第 {submenu+1} / {path[2].length} 节</small>
 {path[2][submenu+1]?<button className="jump" onClick={()=>link(path[2][submenu+1])}>本组下一节 · {mods[path[2][submenu+1]]?.[0]||title(path[2][submenu+1])} →</button>:<button className="jump" onClick={()=>choose(at)}>回到本组目录</button>}</div>}</main>
 <OutlineDrawer open={outline} subject={subject} onSubjectChange={changeSubject} onClose={()=>openOutline(false)} onJump={jump}/>
 </div>
}
