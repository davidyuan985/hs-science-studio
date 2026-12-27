import type {ReactNode} from 'react'
import {Formula, Text} from '../ui'
import type {KnowledgeCard, LessonSection} from '../platform/schema'
import './lesson-article.css'

/** 一条公式的可选小标题列表渲染 */
function Formulas({items}:{items?:string[]}){
 return items&&items.length>0?<div className="la-formulas">{items.map((f,i)=><Formula key={i} value={f}/>)}</div>:null
}

/** 逐块渲染正文：定义 / 实验 / 定理 / 二级结论 / 反例 / 法则 / 例题 */
function LevelBadge({level}:{level?:string}){
 return level?<i className={'la-lvl la-lvl-'+level.toLowerCase()}>{level}</i>:null
}

function Block({section,renderLab}:{section:LessonSection;renderLab:()=>ReactNode}){
 const lvl=<LevelBadge level={section.level}/>
 if(section.kind==='definition')
  return <section className="la-block la-def">
   <h3 className="la-title"><span className="la-tag">定义</span>{lvl}<Text text={section.title}/></h3>
   <p className="la-body"><Text text={section.body}/></p>
   <Formulas items={section.formulas}/>
  </section>

 if(section.kind==='lab')
  return <section className="la-block la-lab">
   <h3 className="la-title"><span className="la-tag lab">实验室</span>{lvl}<Text text={section.title}/></h3>
   {section.caption&&<p className="la-caption"><Text text={section.caption}/></p>}
   <div className="la-lab-slot">{renderLab()}</div>
  </section>

 if(section.kind==='theorem')
  return <section className="la-block la-thm">
   <h3 className="la-title"><span className="la-tag">定理</span>{lvl}<Text text={section.title}/></h3>
   {section.condition&&<p className="la-if"><b>条件</b><Text text={section.condition}/></p>}
   <p className="la-then"><b>结论</b><Text text={section.conclusion}/></p>
   <Formulas items={section.formulas}/>
   {section.proof&&<details className="la-proof"><summary>查看证明</summary><p><Text text={section.proof}/></p></details>}
  </section>

 if(section.kind==='corollary')
  return <section className="la-block la-cor">
   <h3 className="la-title"><span className="la-tag">二级结论</span>{lvl}<Text text={section.title}/></h3>
   {section.condition&&<p className="la-if"><b>前提</b><Text text={section.condition}/></p>}
   <p className="la-then"><b>结论</b><Text text={section.conclusion}/></p>
   <Formulas items={section.formulas}/>
   {section.proof&&<details className="la-proof"><summary>展开推导与证明</summary><p><Text text={section.proof}/></p></details>}
  </section>

 if(section.kind==='counterexample')
  return <section className="la-block la-ctr">
   <h3 className="la-title"><span className="la-tag">反例辨析</span>{lvl}<Text text={section.title}/></h3>
   <p className="la-claim"><b>常见误判</b><Text text={section.claim}/></p>
   <p className="la-flaw"><b>错因</b><Text text={section.flaw}/></p>
   <p className="la-counter"><b>反例</b><Text text={section.example}/></p>
  </section>

 if(section.kind==='rule')
  return <section className="la-block la-rule">
   <h3 className="la-title"><span className="la-tag">法则</span>{lvl}<Text text={section.title}/></h3>
   <ol className="la-steps">{section.steps.map((s,i)=><li key={i}><Text text={s}/></li>)}</ol>
   {section.warning&&<p className="la-warn"><b>易错</b><Text text={section.warning}/></p>}
  </section>

 return <section className="la-block la-ex">
  <h3 className="la-title"><span className="la-tag">例题</span>{lvl}<Text text={section.title}/></h3>
  <p className="la-ask"><Text text={section.prompt}/></p>
  <details className="la-solve"><summary>展开解析</summary>
   <ol className="la-steps">{section.steps.map((s,i)=><li key={i}><Text text={s}/></li>)}</ol>
   <p className="la-answer"><b>答案</b><Text text={section.answer}/></p>
  </details>
 </section>
}

/**
 * 教材正文：把知识卡的 sections 排成「定义 → 实验室 → 定理 → 法则 → 例题」的连续讲解，
 * 遇到 lab 块就地插入调用方传入的实验组件（例如 <Enlarge><ConicLab .../></Enlarge>）。
 */
export function LessonArticle({card,renderLab}:{card:KnowledgeCard;renderLab:()=>ReactNode}){
 const sections=card.sections??[]
 if(sections.length===0)return null
 const boundaries=card.boundaries??[],mistakes=card.commonMistakes??[],formulas=card.formulas??[]
 return <div className="lesson-article">
  <header className="la-head">
   <small>{card.chapter}{card.levels?.length?' · '+card.levels.join(' / '):''}</small>
   <h2><Text text={card.title}/></h2>
   {formulas.length>0&&<Formulas items={formulas.slice(0,3)}/>}
  </header>
  {sections.map((s,i)=><Block key={i} section={s} renderLab={renderLab}/>)}
  {card.intuition&&<p className="la-note"><b>看穿它</b><Text text={card.intuition}/></p>}
  {boundaries.length>0&&<section className="la-block la-edge">
   <h3 className="la-title"><span className="la-tag">边界</span>什么时候这样用不成立</h3>
   <ul className="la-list">{boundaries.map((s,i)=><li key={i}><Text text={s}/></li>)}</ul>
  </section>}
  {mistakes.length>0&&<section className="la-block la-miss">
   <h3 className="la-title"><span className="la-tag">踩坑</span>最容易出错的地方</h3>
   <ul className="la-list">{mistakes.map((s,i)=><li key={i}><Text text={s}/></li>)}</ul>
  </section>}
 </div>
}

export default LessonArticle
