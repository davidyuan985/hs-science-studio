import {storage} from './storage'
import {QuestionArt,Citation,Enlarge} from './Visual'
import {lazy,Suspense,useState} from 'react'
import {Text} from './ui'
import {BasicVisual,Table} from './BasicVisual'
import {foundations} from './foundations'
import {units} from './units'
import './foundation.css'
import {ReadPrompt} from './ReadPrompt'
import {QuickDiagnosis} from './QuickDiagnosis'
import {PaperCheck} from './PaperCheck'
import {Recall,hasRecall} from './Recall'
import {ExamWalkthrough} from './ExamWalkthrough'
import {MascotCard,personas,pickPersona} from './Mascot'
import {getKnowledgeByLesson} from './platform/knowledge'
import type {ErrorTagId,LabSnapshot,StudentTier} from './platform/schema'
import {getLessonErrorTags} from './adaptive/errorTags'
import {TIER_LABELS,getEffectiveTier,readProfile,recordAttempt,recordHelperOpen,setTierOverride} from './adaptive/profile'
import {CompanionPanel} from './companion/CompanionPanel'
import {LessonArticle} from './components/LessonArticle'
import {ExamPractice} from './components/ExamPractice'

const ConicLab = lazy(() => import('./labs/conics/ConicLab'))

const day=86400000
const steps=['理解','原理','真题','自测']
/** 有教材正文的课程，第 0 步叫「正文与实验」，标签也跟着换。 */
const stepsFor=(id:string)=>getKnowledgeByLesson(id)?.sections?.length?['正文与实验',...steps.slice(1)]:steps
type RecordStep={step?:number;due?:number;first?:boolean;recovered?:boolean;round?:number;recent?:boolean}
const cache:Record<string,RecordStep>={}
export function progress(id:string):RecordStep{
 if(cache[id])return cache[id]
 try{return JSON.parse(storage.getItem('base-v1-'+id)||'{}')||{}}catch{return {}}
}
export function due(id:string){const r=progress(id);return !!r.due&&r.due<=Date.now()}
export function badge(id:string){
 const r=progress(id),names=stepsFor(id)
 return due(id)?'到期 · 再做一次':r.due?r.recovered?'复习答对 · 一周后再看':r.recent===false?'需要巩固 · 一天后再试':r.first?'首次答对 · 明天再试':'需要巩固 · 明天再试':names[r.step??-1]?'上次读到 · '+names[r.step!]:''
}
export const title=(id:string)=>foundations[id]?.name||units[id]?.name||({sets:'交集与并集',quad:'二次函数图像',ellipse:'椭圆的两个焦点',normal:'线面垂直判定',practice:'指数换元 · 独立迁移',angle:'二面角 · 为什么要作两条垂线'} as Record<string,string>)[id]
export function Foundation({id,link,exit}:{id:string;link:(id:string)=>void;exit:()=>void}){
 const f=foundations[id]
 const knowledge=getKnowledgeByLesson(id)
 const conicTags=getLessonErrorTags(id)
 const [profile,setProfile]=useState(()=>readProfile())
 const tier=getEffectiveTier(profile,f.stage)
 const [labSnapshot,setLabSnapshot]=useState<LabSnapshot|undefined>()
 const [focusedTag,setFocusedTag]=useState<ErrorTagId|undefined>(profile.lastWrongTag)
 const [repeat]=useState(()=>due(id)),[round]=useState(()=>progress(id).round??0)
 const [reviewed,showResult]=useState(false)
 const [order]=useState(()=>{const a=f.options.map((_,idx)=>idx)
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a})
 const [step,change]=useState(()=>due(id)?3:progress(id).step??0)
 const [hint,reveal]=useState(()=>tier==='foundation'?Math.min(1,f.hints.length):0),[choice,answer]=useState(-1),[lost,warn]=useState(false)
 const changeTier=(next?:StudentTier)=>{
  const updated=setTierOverride(next)
  setProfile(updated)
  if(next==='foundation'&&hint===0)reveal(Math.min(1,f.hints.length))
 }
 const save=(patch:RecordStep)=>{
 const r=cache[id]={...progress(id),...patch}
 try{storage.setItem('base-v1-'+id,JSON.stringify(r))}catch{warn(true)}
 }
 const go=(i:number)=>{change(i);save({step:i});window.scrollTo(0,0)}
 const select=(j:number)=>{
 const ok=f.correct===j,r=progress(id)
 if(choice===-1&&(!r.due||due(id)))save({step:3,first:r.first??ok,recovered:!!r.due&&ok,due:Date.now()+(r.due&&ok?7:1)*day})
 if(conicTags.length>0)setProfile(recordAttempt(id,conicTags,ok,hint))
 answer(j)
 }
 const renderLab=()=>knowledge?.labMode?<Enlarge><Suspense fallback={<p>正在加载二次曲线三联动实验…</p>}><ConicLab lessonId={id} mode={knowledge.labMode} preset={knowledge.labPreset} onSnapshot={setLabSnapshot}/></Suspense></Enlarge>:null
 const hasArticle=!!knowledge?.sections?.length
 const stepNames=stepsFor(id)
 const depthLabel=knowledge?.levels?.length?knowledge.levels.join(' / '):f.stage<=1?'L1 基础':f.stage<=3?'L2 进阶':'L3 综合'
 return <article className="leaf focus basic">
 <small>{depthLabel}　·　{f.book}</small><h1>{f.name}</h1><div className="source">{f.exam}</div><Citation source={f.source}/>
 <div className="adaptive-bar" role="region" aria-label="自适应学习档位">
  <div><strong>当前档位：{TIER_LABELS[tier].label}</strong><span>（{TIER_LABELS[tier].tip}）</span></div>
  <div className="adaptive-tier-btns">
   <button type="button" aria-pressed={!profile.tierOverride} onClick={()=>changeTier(undefined)}>自动</button>
   {(['foundation','consolidation','challenge'] as StudentTier[]).map(t=><button key={t} type="button" aria-pressed={profile.tierOverride===t} onClick={()=>changeTier(t)}>{TIER_LABELS[t].short}</button>)}
  </div>
 </div>
 <div className="pathway">{stepNames.map((s,i)=><button key={s} aria-pressed={step===i} onClick={()=>go(i)}>{s}</button>)}</div>
 {lost&&<small>浏览器禁止保存，关闭页面后进度可能丢失。</small>}
 {step===0&&(hasArticle&&knowledge?<>
  <LessonArticle card={knowledge} renderLab={renderLab}/>
  <details className="basic-extra"><summary>展开吉祥物讲解与基础示意动画（SVG）</summary>
   <MascotCard id={id} stage={f.stage} size="chibi" mood="idle" richText={f.intro}/>
   <Enlarge><BasicVisual id={id}/></Enlarge>
  </details>
 </>:<><MascotCard id={id} stage={f.stage} size="chibi" mood="idle" richText={f.intro}/>{renderLab()}<details open={!knowledge?.labMode}><summary>{knowledge?.labMode?'展开基础示意动画（SVG）':'图示'}</summary><Enlarge><BasicVisual id={id}/></Enlarge></details></>)}
 {step===1&&<><h2>为什么这样做？</h2><MascotCard id={id} stage={f.stage} size="chibi" mood="think" richText={f.why}/><div className="explain"><Text text={f.rule}/></div>
 {knowledge?.labMode&&renderLab()}
 <details><summary>带着这一步，再试一次</summary><Enlarge><BasicVisual id={id}/></Enlarge></details></>}
 {step===2&&<><small>按原题拆步，先自己想一步，再随时展开下方可视化原题讲解（不用翻试卷）。</small><p><Text text={f.ask}/></p>{id==='dataTable'&&<Table plain/>}<ReadPrompt id={id}/>
 {hint>0&&<MascotCard id={id} stage={f.stage} size="chibi" mood="think">
  {f.hints.slice(0,hint).map((x,k)=><p key={x} className="clue">{k===0&&<b>{personas[pickPersona(id,f.stage)].hintLead}</b>}<Text text={x}/></p>)}
 </MascotCard>}
 <PaperCheck id={id} link={link}/>{hint<f.hints.length&&<button className="reveal" onClick={()=>{reveal(hint+1);if(conicTags.length>0)setProfile(recordHelperOpen())}}>只看一步提示　{hint}/{f.hints.length}</button>}
 <ExamWalkthrough id={id} exam={f.exam} ask={f.ask} steps={f.hints} result={f.result} visual={id==='dataTable'?<Table/>:<BasicVisual id={id}/>}/>
 {knowledge?.examItems?.length?<ExamPractice items={knowledge.examItems}/>:null}</>}
 {step===3&&<><small>{repeat?'到期复习 · 先用选择题快速核验，本轮首次作答计入复习记录。':'独立小测 · 改换条件，先想思路再选，仅记录本轮第一次作答。'}</small><p><Text text={f.test}/></p>
 <Citation source={f.questionSource}/><QuestionArt figures={f.figures} answered={choice>=0} wrong={choice>=0&&choice!==f.correct}/>
 <div className="choices">{order.map(j=><button key={j} disabled={choice===f.correct&&choice!==j} aria-pressed={choice===j} onClick={()=>select(j)}><Text text={f.options[j]}/></button>)}</div>
 {choice>=0&&<><Citation source={f.solutionSource}/><MascotCard id={id} stage={f.stage} size="chibi" mood={choice===f.correct?'happy':'sad'} asStatus prefix={choice===f.correct?'这次答对了。':'再检查一下。'} richText={f.feedback[choice]}/><small>{badge(id)}。答对一道题还需要隔天复查。</small></>}
 {knowledge?.examItems?.length?<ExamPractice items={knowledge.examItems}/>:null}
 {hasRecall(id)&&<details><summary>可选：不看选项，换数心算再练</summary><Recall id={id} round={round+(repeat?0:2)} record={repeat&&!reviewed?ok=>{save({step:3,round:round+1,recent:ok,recovered:ok,due:Date.now()+day*(ok?7:1)});if(conicTags.length>0)setProfile(recordAttempt(id,conicTags,ok,0));showResult(true)}:undefined}/></details>}
 {choice>=0&&choice!==f.correct&&<QuickDiagnosis id={id} link={link} onTagFocus={setFocusedTag}/>}
 {choice>=0&&choice!==f.correct&&<button className="jump" onClick={()=>go(1)}>回到这一步的原理</button>}
 </>}
 <div className="turns"><button disabled={!step} onClick={()=>go(step-1)}>上一步</button><button onClick={()=>step===3?exit():go(step+1)}>{['看原理','试做真题','独立做一次','回到目录'][step]}</button></div>
 {f.back&&<button className="jump" onClick={()=>link(f.back)}>← 先补　{title(f.back)}</button>}
 {f.next&&title(f.next)&&<button className="jump branch" onClick={()=>link(f.next)}>接着学　{title(f.next)} →</button>}
 <CompanionPanel context={{lessonId:id,lessonTitle:f.name,tier,lastWrongTag:focusedTag||profile.lastWrongTag,quizUnanswered:step===3&&choice!==f.correct,labSnapshot}} onJumpLesson={link}/>
 </article>
}
