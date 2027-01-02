import {aliases,firstQuestions,groups,paths,mods} from './catalogData'
import {BackupPanel} from './BackupPanel'
import {storage} from './storage'
import {Text} from './ui'
import {lazy,Suspense,useEffect,useMemo,useState} from 'react'
import {ArrowLeft,Cloud,Library,ListTree,Sparkles,Sun,Moon,PanelRightOpen,PanelRightClose} from 'lucide-react'
import {Normal} from './Normal'
import {sample} from './sample'
import apache from '../research/reuse/gaoshu/LICENSE?raw'
import mit from '../research/reuse/math-viz-demos/LICENSE?raw'
import three from '../node_modules/three/LICENSE?raw'
import './trial.css'

import {Focus} from './Focus'
import {units} from './units'
import {ReadPrompt} from './ReadPrompt'
import {PaperCheck} from './PaperCheck'
import {Foundation,due,title} from './Foundation'
import {foundations} from './foundations'
import {ExamWalkthrough} from './ExamWalkthrough'
import {Live,type Model} from './Live'
import {Enlarge} from './Visual'
import {SUBJECTS} from './platform/subjects'
import {BRAND} from './platform/brand'
import {buildModulesFor} from './platform/modules'
import {SUBJECT_HOTKEYS,SUBJECT_ROUTES} from './platform/subjectCatalog'
import {applyTheme,readTheme,type ThemeMode} from './platform/theme'
import type {LabSnapshot,SubjectId} from './platform/schema'
import {renderLabSlot} from './labs/registry'
import {markCardRead} from './adaptive/cardRead'
import {getCachedBankMeta,getCachedExamsByModule,loadSubjectExamBank,type BankMeta} from './platform/examBank'
import {OutlineDrawer} from './components/OutlineDrawer'
import {HomeDashboard} from './components/HomeDashboard'
import {courseUrl} from './navigation'
import {getEffectiveTier,readProfile} from './adaptive/profile'
import {ProfilePanel} from './adaptive/ProfilePanel'
import {CompanionPanel} from './companion/CompanionPanel'
import {getKnowledgeByLesson,isSubjectKnowledgeLoaded,knowledgeCards,loadSubjectKnowledge,subscribeKnowledge} from './platform/knowledge'
import {readSavedSyncCode,type SyncStatusEventDetail} from './syncClient'
import {LessonArticle} from './components/LessonArticle'
import {ExamPractice} from './components/ExamPractice'

const QuestionBankViewLazy=lazy(()=>import('./components/QuestionBankView'))
const MnemonicBankViewLazy=lazy(()=>import('./components/MnemonicBankView'))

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

function readDockPref(): boolean {
 try {
  const saved = localStorage.getItem('ui-ai-dock')
  if (saved === '0') return false
  if (saved === '1') return true
 } catch {
  /* ignore */
 }
 return true
}

export function Trial({list,Mark}:{list:Link[];Mark:()=>React.JSX.Element}){
 const [subject,setSubject]=useState<SubjectId>(()=>{try{const saved=localStorage.getItem('ui-subject') as SubjectId|null;if(saved&&SUBJECTS[saved]?.enabled)return saved}catch{}return 'math'})
 const [at,select]=useState(()=>{try{const n=Number(storage.getItem('trial-stage'))||0;return Math.min(Math.max(0,n),groups.length-1)}catch{return 0}})
 const [active,open]=useState('')
 const [labSnapshot,setLabSnapshot]=useState<LabSnapshot|undefined>()
 useEffect(()=>{setLabSnapshot(undefined)},[active])
 const [selectedModuleId,setSelectedModuleId]=useState<string|null>(null)
 const [outline,openOutline]=useState(false)
 const [bankOpen,setBankOpen]=useState(false)
 const [mnemonicOpen,setMnemonicOpen]=useState(false)
 const [bankRev,setBankRev]=useState(0)
 const [knowledgeRev,setKnowledgeRev]=useState(0)
 const [syncState,setSyncState]=useState<'idle'|'syncing'|'synced'|'error'>('idle')
 const [hasSyncCode,setHasSyncCode]=useState<boolean>(()=>Boolean(readSavedSyncCode()))
 const [theme,setTheme]=useState<ThemeMode>(readTheme)
 const [dockOpen,setDockOpen]=useState<boolean>(readDockPref)
 const [isWide,setIsWide]=useState<boolean>(()=>(typeof window!=='undefined'?window.innerWidth>=1180:false))

 useEffect(()=>{applyTheme(theme)},[theme])
 useEffect(()=>{try{localStorage.setItem('ui-subject',subject)}catch{}},[subject])
 useEffect(()=>{try{localStorage.setItem('ui-ai-dock',dockOpen?'1':'0')}catch{}},[dockOpen])
 useEffect(()=>{
  const mq=window.matchMedia('(min-width: 1180px)')
  const sync=()=>setIsWide(mq.matches)
  sync()
  mq.addEventListener('change',sync)
  return ()=>mq.removeEventListener('change',sync)
 },[])

 useEffect(()=>{
  const unsub=subscribeKnowledge(()=>setKnowledgeRev(v=>v+1))
  const onSync=(ev:Event)=>{
   const d=(ev as CustomEvent<SyncStatusEventDetail>).detail
   if(d?.state)setSyncState(d.state)
   setHasSyncCode(Boolean(readSavedSyncCode()))
  }
  window.addEventListener('shijie-sync-status',onSync)
  return ()=>{unsub();window.removeEventListener('shijie-sync-status',onSync)}
 },[])
 useEffect(()=>{
  let alive=true
  void loadSubjectKnowledge(subject).then(()=>{if(alive)setKnowledgeRev(v=>v+1)}).catch(()=>{})
  void loadSubjectExamBank(subject).then(()=>{if(alive)setBankRev(v=>v+1)}).catch(()=>{})
  return ()=>{alive=false}
 },[subject])
 const changeSubject=(next:SubjectId)=>{if(!SUBJECTS[next]?.enabled)return;setSubject(next);setSelectedModuleId(null);open('');setQuery('')}
 const toggleTheme=()=>setTheme(t=>t==='dark'?'light':'dark')
 const modules=useMemo(()=>buildModulesFor(subject),[active,selectedModuleId,subject,knowledgeRev])
 const importedBank=useMemo(()=>selectedModuleId?getCachedExamsByModule(selectedModuleId):[],[selectedModuleId,bankRev])
 const importedMeta:BankMeta=useMemo(()=>getCachedBankMeta(subject),[subject,bankRev])
 const [query,setQuery]=useState('')
 const [filter,apply]=useState(0)
 const [pathIndex,setPath]=useState(()=>{try{return Number(storage.getItem('lesson-path-'+at)??-1)}catch{return -1}})
 useEffect(()=>{try{storage.setItem('lesson-path-'+at,String(pathIndex))}catch{}},[at,pathIndex])
 const path=paths[at]?.[pathIndex]
 const submenu=path?.[2].indexOf(active)??-1
 const [last,remember]=useState(()=>{try{return storage.getItem('foundation-last')||''}catch{return ''}})
 void last; void filter; void due
 const choose=(n:number,id='')=>{if(at!==n){apply(0);setPath(-1)}
 select(n);open(id);if(id)remember(id);try{if(id)storage.setItem('foundation-last',id);storage.setItem('trial-stage',String(n))}catch{}window.scrollTo(0,0)}
 const m=mods[active]
 const modCard=m?getKnowledgeByLesson(active):undefined
 useEffect(()=>{
  if(active&&!foundations[active]&&active!=='normal'&&!units[active]&&!mods[active]&&getKnowledgeByLesson(active)){
   markCardRead(active)
  }
 },[active,knowledgeRev])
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

 const canDock = Boolean(active) && !foundations[active] && isWide
 const companionContext = {
  lessonId: active || undefined,
  lessonTitle: m?.[0] || getKnowledgeByLesson(active)?.title || (active ? title(active) : `${SUBJECTS[subject].shortName}课程目录`),
  tier: getEffectiveTier(readProfile(), at),
  labSnapshot,
 }

 return <div className="trial">
  <header className="site-header">
   <div className="top wrap">
    <button
     type="button"
     className="brand"
     onClick={()=>{setBankOpen(false);setMnemonicOpen(false);choose(at);setSelectedModuleId(null)}}
    >
     <span className="brand-mark" aria-hidden="true"><Mark/></span>
     <span className="brand-text">{BRAND.name}</span>
    </button>

    <nav className="header-nav" aria-label="学科导航">
     {Object.values(SUBJECTS).map(item=>(
      <button
       key={item.id}
       type="button"
       className="header-nav-item"
       aria-current={subject===item.id?'page':undefined}
       disabled={!item.enabled}
       onClick={()=>{if(item.enabled)changeSubject(item.id)}}
      >
       {item.shortName}
      </button>
     ))}
    </nav>

    <div className="header-actions">
     {active&&<button type="button" className="header-btn" onClick={()=>choose(at)}><ArrowLeft size={16}/><span>返回模块</span></button>}
     {canDock&&<button
      type="button"
      className="header-btn header-dock-btn"
      aria-pressed={dockOpen}
      onClick={()=>setDockOpen(v=>!v)}
      title={dockOpen?'收起右侧 AI 伴读栏':'展开右侧 AI 伴读栏'}
     >
      {dockOpen?<PanelRightClose size={16}/>:<PanelRightOpen size={16}/>}
      <span>{dockOpen?'收起学伴':'AI 学伴'}</span>
     </button>}
     <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label={theme==='dark'?'切换到浅绿亮色主题':'切换到暖炭暗色主题'}
      title={theme==='dark'?'切换到浅绿亮色主题':'切换到暖炭暗色主题'}
     >
      {theme==='dark'?<Sun size={17}/>:<Moon size={17}/>}
     </button>
     {hasSyncCode&&<button
      type="button"
      className="header-btn"
      title={syncState==='syncing'?'正在自动同步至云端…':syncState==='synced'?'已自动同步至云端':syncState==='error'?'上次自动同步失败，点击查看':'已绑定云同步码，点击管理'}
      onClick={()=>{setBankOpen(false);choose(at);setTimeout(()=>{const el=document.querySelector('details.backup') as HTMLDetailsElement|null;if(el){el.open=true;el.scrollIntoView({behavior:'smooth',block:'center'})}},80)}}
     >
      <Cloud size={15}/>
      <span>{syncState==='syncing'?'同步中':syncState==='error'?'同步异常':'已同步'}</span>
     </button>}
     <button type="button" className="header-btn" aria-pressed={mnemonicOpen} onClick={()=>{setBankOpen(false);setMnemonicOpen(v=>!v)}}>
      <Sparkles size={16}/>
      <span>口诀</span>
     </button>
     <button type="button" className="header-btn" aria-pressed={bankOpen} onClick={()=>{setMnemonicOpen(false);setBankOpen(v=>!v)}}>
      <Library size={16}/>
      <span>题库</span>
     </button>
     <button type="button" className="outline-open" onClick={()=>openOutline(true)} aria-haspopup="dialog">
      <ListTree size={16}/>
      <span>全书总目录</span>
     </button>
     <a className="header-btn hd-cross-link" href="/humanities/" title="切换至语英政史地文科站">文科 ↗</a>
     <a className="header-btn hd-portal-link" href="/" title="返回双科门户">门户</a>
    </div>
   </div>
  </header>

  <div className={`workspace-shell${canDock&&dockOpen?' has-dock':''}`}>
   <main>
    {mnemonicOpen?<Suspense fallback={<p style={{padding:'24px'}}>正在加载口诀速查…</p>}><MnemonicBankViewLazy subject={subject} onSubjectChange={changeSubject} onJumpLesson={id=>{setMnemonicOpen(false);setBankOpen(false);jump(id)}} onBack={()=>setMnemonicOpen(false)}/></Suspense>:bankOpen?<Suspense fallback={<p style={{padding:'24px'}}>正在加载题库系统…</p>}><QuestionBankViewLazy subject={subject} onSubjectChange={changeSubject} onJumpLesson={id=>{setBankOpen(false);jump(id)}} onBack={()=>setBankOpen(false)}/></Suspense>:!isSubjectKnowledgeLoaded(subject)&&!active?<p style={{padding:'24px'}}>正在加载{SUBJECTS[subject].shortName}课程…</p>:foundations[active]?<Foundation key={active} id={active} link={link} exit={()=>choose(at)}/>:active==='normal'?<Chapter link={link}/>:units[active]&&!m?<Focus key={active} id={active} link={link} lab={active==='area'?<Live id="area"/>:null}/>:m?<article className="leaf"><small>{m[2]}</small><h1>{m[0]}</h1><p>{m[3]}</p><Enlarge><Live id={active as Model}/></Enlarge>{modCard?.sections?.length?<LessonArticle card={modCard} renderLab={()=>modCard.labMode?renderLabSlot(modCard,setLabSnapshot):null}/>:null}<ExamWalkthrough id={active} exam={m[2]} ask={m[3]} steps={[m[4]]} result="可结合上方互动图重新拖动验证每一步条件。" summaryText="回到高考 · 可视化原题讲解"/>{modCard?.examItems?.length?<ExamPractice items={modCard.examItems}/>:null}{active==='ellipse'&&<button className="jump" onClick={()=>link('focus26')}>2026 首问 · 自己写方程 →</button>}{active==='wave'&&<button className="jump" onClick={()=>link('trig')}>← 回看特殊角</button>}{active==='wave'&&<button className="jump" onClick={()=>link('even')}>进阶 · 根据对称性找相位 →</button>}<button className="leaf-back" onClick={()=>choose(at)}>返回目录</button></article>:active&&getKnowledgeByLesson(active)?(()=>{const card=getKnowledgeByLesson(active)!;const old=list.find(l=>l.id===active);const hasLabBlock=card.sections?.some(s=>s.kind==='lab');return <article className="leaf"><small>{(card.levels??['L1','L2','L3']).join(' / ')}　·　{card.chapter}</small><h1><Text text={card.title}/></h1><p><Text text={card.intuition}/></p>{card.labMode&&!hasLabBlock&&renderLabSlot(card,setLabSnapshot)}{card.sections?.length?<LessonArticle card={card} renderLab={()=>renderLabSlot(card,setLabSnapshot)}/>:null}{card.examItems?.length?<ExamPractice items={card.examItems}/>:null}{old&&<a className="jump" href={old.url}>打开互动图像旧版页 →</a>}<button className="leaf-back" onClick={()=>choose(at)}>返回目录</button></article>})():<>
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
    <div className="hd-footer-cards">
     <ProfilePanel onJump={link}/>
     <BackupPanel/>
     <details className="hd-meta-details"><summary>高中多学科知识体系路线（数学、物理、化学、生物已全部开放）</summary><div className="hd-subject-roadmap">{Object.values(SUBJECTS).map(s=><div key={s.id} className={`hd-roadmap-item${s.enabled?' is-enabled':''}`}><strong>{s.name}</strong> · {s.statusText}<br/><small>{s.description}</small></div>)}</div></details>
     <details className="hd-meta-details"><summary>模型来源与开源许可</summary><p>正弦定理、椭圆、割线和二面角取自 qzp001 的不变量动态模型实验室（gitcode.com/qzp001/gaoshu，8acf7a1，代码 Apache 2.0，文档 CC BY 4.0，creativecommons.org/licenses/by/4.0/）。正弦曲线来自一知未来 math-viz-demos（2c3a88d）。已调整手机排版、导航、说明和拖动轨迹。立体几何样章用 Three.js 投影。教学文字与教材例图对应，非教材原文。</p><pre>{apache+'\n'+mit+'\n'+three}</pre></details>
    </div></>}
    {active&&!bankOpen&&!mnemonicOpen&&path&&submenu>=0&&<div className="routebox routed"><small>{path[0]} · 第 {submenu+1} / {path[2].length} 节</small>
    {path[2][submenu+1]?<button className="jump" onClick={()=>link(path[2][submenu+1])}>本组下一节 · {mods[path[2][submenu+1]]?.[0]||title(path[2][submenu+1])} →</button>:<button className="jump" onClick={()=>choose(at)}>回到本组目录</button>}</div>}
   </main>

   {!bankOpen&&!mnemonicOpen&&!foundations[active]&&(canDock?(dockOpen?<CompanionPanel context={companionContext} onJumpLesson={link} docked onCloseDock={()=>setDockOpen(false)}/>:null):<CompanionPanel context={companionContext} onJumpLesson={link}/>)}
  </div>
  <OutlineDrawer open={outline} subject={subject} onSubjectChange={changeSubject} onClose={()=>openOutline(false)} onJump={id=>{setBankOpen(false);setMnemonicOpen(false);jump(id)}}/>
 </div>
}
