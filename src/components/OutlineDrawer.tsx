import {useEffect,useMemo,useRef,useState} from 'react'
import {X,Search} from 'lucide-react'
import {groups,mods,paths} from '../catalogData'
import {foundations} from '../foundations'
import {units} from '../units'
import {courses} from '../content'
import {parts} from '../courseParts'
import {knowledgeCards,getKnowledgeByLesson,isSubjectKnowledgeLoaded,loadSubjectKnowledge,subscribeKnowledge} from '../platform/knowledge'
import {SUBJECTS} from '../platform/subjects'
import {BRAND} from '../platform/brand'
import {badge,title as lessonTitle} from '../Foundation'
import {readExamProgress,summarizeExamItems} from '../adaptive/examProgress'
import type {KnowledgeLevel,SubjectId} from '../platform/schema'
import {BIOLOGY_MODULES,CHEMISTRY_MODULES,PHYSICS_MODULES} from '../platform/subjectCatalog'
import {Text} from '../ui'
import './outline.css'

/** 课时深度层级参考徽章：L1 基础 / L2 进阶 / L3 综合（替代旧版 0～40 分档） */
export const bandLabel=(stage:number)=>stage<=1?'L1':stage<=3?'L2':'L3'

/** 有可视化实验室的课时：互动模型（mods）或圆锥曲线三联动实验（labMode）。 */
const staticLabIds=new Set<string>(Object.keys(mods))
const hasLab=(id:string)=>staticLabIds.has(id)||!!getKnowledgeByLesson(id)?.labMode

/** 已经登记进 groups 的课时 ID */
const grouped=new Set<string>(groups.flatMap(secList=>secList.flatMap(([,ids])=>ids)))

export type OutlineEntry={
 id:string
 name:string
 module:string
 stage:number
 lab:boolean
 article:boolean
 levels:KnowledgeLevel[]
 examCount:number
}
export type OutlineGroup={module:string;entries:OutlineEntry[]}

const cacheBySubject:Partial<Record<SubjectId,OutlineGroup[]>>={}

/** 课时标题：模型 → 基础课 → 进阶课 → 旧版基础课 → 专题页 → Foundation 兜底 */
function nameOf(id:string){
 const fromCourse=courses.find(course=>course.id===id)?.title
 const fromPart=parts.find(part=>part[0]===id)?.[1]
 return mods[id]?.[0]||foundations[id]?.name||units[id]?.name||fromCourse||fromPart||lessonTitle(id)||getKnowledgeByLesson(id)?.title||id
}

/**
 * 按学科汇总课时目录：数学保持原分组顺序，跳过非数学卡片；物理按 PHYSICS_MODULES 组织。
 */
export function buildOutline(subject:SubjectId='math'):OutlineGroup[]{
 if(cacheBySubject[subject]&&isSubjectKnowledgeLoaded(subject))return cacheBySubject[subject]!
 if(subject!=='math'){
  const metaList=subject==='physics'?PHYSICS_MODULES:subject==='chemistry'?CHEMISTRY_MODULES:subject==='biology'?BIOLOGY_MODULES:[]
  const result=metaList.map(meta=>({
   module:meta.title,
   entries:knowledgeCards
    .filter(card=>card.subject===subject&&card.module===meta.title)
    .map(card=>({
     id:card.lessonId,
     name:card.title,
     module:meta.title,
     stage:card.stage,
     lab:!!card.labMode,
     article:(card.sections?.length??0)>0,
     levels:card.levels??['L1','L2','L3'],
     examCount:card.examItems?.length??0,
    })),
  })).filter(g=>g.entries.length>0)
  if(isSubjectKnowledgeLoaded(subject))cacheBySubject[subject]=result
  return result
 }
 const entries=new Map<string,OutlineEntry>()
 const add=(id:string,module:string,stage:number)=>{
  if(entries.has(id))return
  const name=nameOf(id)
  const level=mods[id]?stage:foundations[id]?.stage??units[id]?.stage??stage
  const card=getKnowledgeByLesson(id)
  entries.set(id,{
   id,name,module,stage:level,
   lab:hasLab(id),
   article:(card?.sections?.length??0)>0,
   levels:card?(card.levels??['L1','L2']):[],
   examCount:card?.examItems?.length??0,
  })
 }
 // 目录里已有的模块顺序与档位
 groups.forEach((secList,stage)=>{
  for(const [module,ids] of secList)for(const id of ids)add(id,module,stage)
 })
 // paths 里出现、但 groups 没有登记的专题课时
 for(const list of paths)for(const [, ,ids] of list)for(const id of ids)if(!grouped.has(id))add(id,'换元与探究专题',3)
 // 只出现在数学知识卡里的课时
 for(const card of knowledgeCards)if(card.subject==='math'&&!entries.has(card.lessonId))add(card.lessonId,card.module,card.stage)
 // 同名模块合并到一起
 const order:string[]=[]
 const merged=new Map<string,OutlineEntry[]>()
 for(const entry of entries.values()){
  const bucket=merged.get(entry.module)
  if(bucket)bucket.push(entry)
  else{merged.set(entry.module,[entry]);order.push(entry.module)}
 }
 const result=order.map(module=>({module,entries:merged.get(module)!}))
 if(isSubjectKnowledgeLoaded('math'))cacheBySubject[subject]=result
 return result
}

type Props={
 open:boolean
 subject:SubjectId
 onSubjectChange:(subject:SubjectId)=>void
 onClose:()=>void
 onJump:(id:string)=>void
}

/**
 * 「全书总目录」抽屉：顶部学科栏 + 搜索 + 筛选 + 按知识模块列出当前学科课时。
 * 点某一节直接跳到该课时，并关闭抽屉。
 */
export function OutlineDrawer({open,subject,onSubjectChange,onClose,onJump}:Props){
 const [query,setQuery]=useState('')
 const [chip,setChip]=useState<'all'|'lab'|'l3'|'exam'>('all')
 const closeRef=useRef<HTMLButtonElement>(null)
 const lastFocus=useRef<Element|null>(null)
 const [kRev,setKRev]=useState(0)
 const outline=useMemo(()=>buildOutline(subject),[subject,kRev])
 const examMap=useMemo(()=>open?readExamProgress():{},[open])

 useEffect(()=>{
  if(!open)return
  const unsub=subscribeKnowledge(()=>setKRev(v=>v+1))
  void loadSubjectKnowledge(subject).then(()=>setKRev(v=>v+1)).catch(()=>{})
  return unsub
 },[open,subject])

 useEffect(()=>{
  if(!open)return
  lastFocus.current=document.activeElement
  const prevOverflow=document.body.style.overflow
  document.body.style.overflow='hidden'
  closeRef.current?.focus()
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()}
  window.addEventListener('keydown',key)
  return ()=>{
   window.removeEventListener('keydown',key)
   document.body.style.overflow=prevOverflow
   const back=lastFocus.current
   if(back instanceof HTMLElement)back.focus()
  }
 },[open,onClose])

 const q=query.trim().toLowerCase()

 const sections=useMemo(()=>outline
  .map(({module,entries})=>({module,entries:entries
   .map(entry=>{
    const card=getKnowledgeByLesson(entry.id)
    const exam=summarizeExamItems(card?.examItems,examMap)
    return {...entry,status:badge(entry.id),exam}
   })
   .filter(entry=>{
    if(chip==='lab'&&!entry.lab)return false
    if(chip==='l3'&&!entry.levels.includes('L3'))return false
    if(chip==='exam'&&entry.examCount===0)return false
    if(!q)return true
    const hay=[entry.name,module,entry.id,entry.status,entry.levels.join(' ')].join(' ').toLowerCase()
    return q.split(/\s+/).every(token=>token==='指数对数'?(hay.includes('指数')||hay.includes('对数')):hay.includes(token))
   })}))
  .filter(section=>section.entries.length>0),[outline,chip,q,examMap])

 const total=outline.reduce((n,group)=>n+group.entries.length,0)
 const shown=sections.reduce((n,group)=>n+group.entries.length,0)

 if(!open)return null

 return <div className="outline-mask" role="presentation" onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
  <aside className="outline-drawer" role="dialog" aria-modal="true" aria-label="全书总目录">
   <header className="outline-top">
    <div>
     <b>全书总目录</b>
     <small>{BRAND.name} · {BRAND.subtitle}</small>
    </div>
    <button type="button" className="outline-close" aria-label="关闭总目录" onClick={onClose} ref={closeRef}><X size={20}/></button>
   </header>

   <div className="outline-subjects" aria-label="学科">
    {Object.values(SUBJECTS).map(s=>s.enabled
     ?<button key={s.id} type="button" aria-pressed={subject===s.id} className={'outline-subject'+(subject===s.id?' on':'')} onClick={()=>{onSubjectChange(s.id);setQuery('')}}>
       {s.shortName} · 已开放
      </button>
     :<span key={s.id} className="outline-subject">
       {s.shortName} · 预留
      </span>)}
   </div>

   <div className="outline-tools">
    <label className="outline-search">
     <Search size={16} aria-hidden="true"/>
     <input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜索课时、模块或关键词，如：椭圆、韦达、导数" aria-label="搜索总目录"/>
     {query&&<button type="button" aria-label="清空搜索" onClick={()=>setQuery('')}>×</button>}
    </label>
    <div className="outline-chips" role="group" aria-label="目录筛选">
     {([['all','全部'],['lab','含实验室'],['l3','含 L3 二级结论'],['exam','含真题/模拟']] as const).map(([k,label])=>
      <button key={k} type="button" aria-pressed={chip===k} onClick={()=>setChip(k)}>{label}</button>
     )}
    </div>
   </div>

   <p className="outline-count" role="status">共 {total} 节，当前显示 {shown} 节 · 按知识模块组织，不按分数段截断</p>

   <div className="outline-scroll">
    {sections.length===0&&<p className="outline-empty">没有匹配的课时。试试“集合”“椭圆”“韦达”，或切回“全部”筛选。</p>}
    {sections.map(({module,entries})=><section key={module} className="outline-module">
     <h3>{module}<span>{entries.length}</span></h3>
     <ul>
      {entries.map(entry=><li key={entry.id}>
       <button type="button" data-item={entry.id} onClick={()=>{onJump(entry.id);onClose()}}>
        <span className="outline-name"><Text text={entry.name}/></span>
        <span className="outline-tags">
         {entry.levels.length>0
          ? entry.levels.map(lv=><i key={lv} className={'outline-lvl outline-lvl-'+lv.toLowerCase()}>{lv}</i>)
          : <i className="outline-band" title="难度参考">{bandLabel(entry.stage)}</i>}
         {entry.article&&<i className="outline-text">正文</i>}
         {entry.lab&&<i className="outline-lab">实验室</i>}
         {entry.exam.total>0&&<i className={'outline-exam'+(entry.exam.mastered===entry.exam.total?' ok':'')}>
          真题 {entry.exam.mastered}/{entry.exam.total}{entry.exam.review>0?' · 待巩固 '+entry.exam.review:''}
         </i>}
         {entry.status&&<i className="outline-status">{entry.status}</i>}
        </span>
       </button>
      </li>)}
     </ul>
    </section>)}
   </div>

   <footer className="outline-foot"><small>进度与自测记录只保存在本机浏览器。阅读进度不代表掌握。</small></footer>
  </aside>
 </div>
}

export default OutlineDrawer
