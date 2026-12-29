import {useEffect,useState} from 'react'
import {exportBackup,restoreBackup,parseBackup,maxBytes} from './backup'
import {scope} from './storage'
import {clearSavedSyncCode,generateSyncCode,isValidSyncCode,pullCloudSync,pushCloudSync,readAutoSyncEnabled,readSavedSyncCode,saveAutoSyncEnabled,saveSyncCode,type SyncStatusEventDetail} from './syncClient'

function formatTime(ts:number){
 try{return new Date(ts).toLocaleString('zh-CN',{hour12:false})}catch{return ''}
}

export function BackupPanel(){
 const [message,show]=useState('')
 const [pending,set]=useState('')
 const [syncCode,setSyncCode]=useState<string>(()=>readSavedSyncCode())
 const [autoSync,setAutoSync]=useState<boolean>(()=>readAutoSyncEnabled())
 const [syncBusy,setSyncBusy]=useState(false)
 const [syncMsg,setSyncMsg]=useState('')
 const [cloudPending,setCloudPending]=useState<{raw:string;count:number;updatedAt:number}|null>(null)
 useEffect(()=>{
  const onStatus=(ev:Event)=>{
   const d=(ev as CustomEvent<SyncStatusEventDetail>).detail
   if(d?.message)setSyncMsg(d.message)
  }
  window.addEventListener('shijie-sync-status',onStatus)
  return ()=>window.removeEventListener('shijie-sync-status',onStatus)
 },[])
 function failure(e:unknown){
  show(e instanceof SyntaxError?'无法读取 JSON，请检查文件。':e instanceof DOMException?'本机存储不可用或空间不足。':e instanceof Error?e.message:'操作失败')
 }
 async function save(){
  try{
   const raw=await exportBackup()
   if(navigator.userAgent.includes('ShiJieOffline/1')){
    show(window.prompt('shijie:export',raw)==='ok'?'请在系统文件选择器中保存。':'无法打开文件选择器。')
    return
   }
   const a=document.createElement('a')
   a.download='拾阶-'+scope.subject+'-'+scope.course+'-'+Date.now()+'.json'
   a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   show('已生成备份，请妥善保存下载的 JSON 文件。')
  }catch(e){failure(e)}
 }
 async function load(file?:File){
  set('');show('')
  if(!file)return
  try{
   if(file.size>maxBytes)throw Error('备份超过 4 MB')
   const raw=await file.text()
   const b=parseBackup(raw)
   set(raw);show('校验通过，共 '+(Object.keys(b.local).length+Object.keys(b.progress).length)+' 条记录。恢复将替换当前课程的本机进度。')
  }catch(e){failure(e)}
 }
 async function doPush(){
  const clean=syncCode.trim().toUpperCase()
  if(!isValidSyncCode(clean)){setSyncMsg('请先生成或输入 6–32 位有效同步码。');return}
  setSyncBusy(true);setSyncMsg('');setCloudPending(null)
  try{
   saveSyncCode(clean);setSyncCode(clean)
   const raw=await exportBackup()
   const res=await pushCloudSync(clean,raw)
   setSyncMsg(`已上传至云端（${Math.max(1,Math.round(res.bytes/1024))} KB · ${formatTime(res.updatedAt)}）。在另一台设备输入同一同步码即可拉取。`)
  }catch(e){
   setSyncMsg(e instanceof Error?e.message:'上传失败，请检查网络或服务端是否已启动。')
  }finally{setSyncBusy(false)}
 }
 async function doPull(){
  const clean=syncCode.trim().toUpperCase()
  if(!isValidSyncCode(clean)){setSyncMsg('请先输入 6–32 位有效同步码。');return}
  setSyncBusy(true);setSyncMsg('');setCloudPending(null)
  try{
   saveSyncCode(clean);setSyncCode(clean)
   const res=await pullCloudSync(clean)
   const b=parseBackup(res.backup)
   const count=Object.keys(b.local).length+Object.keys(b.progress).length
   setCloudPending({raw:res.backup,count,updatedAt:res.updatedAt})
   setSyncMsg(`已找到云端存档（${formatTime(res.updatedAt)}，共 ${count} 条记录）。确认后将替换当前浏览器进度。`)
  }catch(e){
   setSyncMsg(e instanceof Error?e.message:'拉取失败，请检查同步码或服务端连接。')
  }finally{setSyncBusy(false)}
 }
 return <details className="backup"><summary>备份与云同步学习进度</summary>
 <p>默认仅保存在本机浏览器（不同访客天然隔离，互不共享）。如需跨设备同步或同机切换学生，可使用下方「同步码」。</p>
 <div className="sync-block" style={{margin:'10px 0 14px',padding:'10px 12px',border:'1px solid var(--border, var(--line, rgba(128,128,128,0.25)))',borderRadius:'10px',display:'grid',gap:'8px'}}>
  <strong style={{fontSize:'0.95rem'}}>轻量云同步（免注册 · 同步码隔离）</strong>
  <div style={{display:'flex',flexWrap:'wrap',gap:'8px',alignItems:'center'}}>
   <input
    type="text"
    aria-label="学习同步码"
    placeholder="如 ABCD-2345 或 昵称-口令"
    value={syncCode}
    onChange={e=>setSyncCode(e.target.value)}
    maxLength={32}
    style={{flex:'1 1 180px',minWidth:0,padding:'6px 10px',borderRadius:'8px',border:'1px solid var(--border, var(--line, rgba(128,128,128,0.3)))',background:'var(--surface, transparent)',color:'inherit'}}
   />
   <button type="button" disabled={syncBusy} onClick={()=>{const c=generateSyncCode();setSyncCode(c);saveSyncCode(c);setCloudPending(null);setSyncMsg(`已生成同步码 ${c}，点击「上传云端」保存当前进度。`)}}>生成同步码</button>
   <button type="button" disabled={syncBusy} onClick={()=>void doPush()}>{syncBusy?'处理中…':'上传云端'}</button>
   <button type="button" disabled={syncBusy} onClick={()=>void doPull()}>拉取云端</button>
   {syncCode&&<button type="button" disabled={syncBusy} onClick={()=>{clearSavedSyncCode();setSyncCode('');setCloudPending(null);setSyncMsg('已清除本机记住的同步码（云端存档未删除）。')}}>清空</button>}
  </div>
  <label style={{display:'inline-flex',alignItems:'center',gap:'6px',fontSize:'0.86rem',cursor:'pointer'}}>
   <input
    type="checkbox"
    checked={autoSync}
    onChange={e=>{const next=e.target.checked;setAutoSync(next);saveAutoSyncEnabled(next);setSyncMsg(next?'已开启自动静默云同步（做题后 4 秒自动上传）。':'已关闭自动静默云同步。')}}
   />
   <span>开启自动静默云同步（绑定同步码后，做题/自评自动备份至云端）</span>
  </label>
  {syncMsg&&<p role="status" style={{margin:0,fontSize:'0.88rem'}}>{syncMsg}</p>}
  {cloudPending&&<div style={{display:'flex',gap:'8px',flexWrap:'wrap'}}>
   <button type="button" onClick={async()=>{
    try{await restoreBackup(cloudPending.raw);setCloudPending(null);setSyncMsg('已恢复云端进度，正在重新加载…');setTimeout(()=>location.reload(),700)}
    catch(e){setSyncMsg(e instanceof Error?e.message:'恢复失败')}
   }}>确认覆盖本机进度（{cloudPending.count} 条）</button>
   <button type="button" onClick={()=>{setCloudPending(null);setSyncMsg('已取消覆盖，本机进度未改动。')}}>取消</button>
  </div>}
 </div>
 <p style={{marginTop:0}}><strong>本地文件备份：</strong>JSON 包含答题、笔记和复习记录，请勿公开分享。</p>
 <button type="button" onClick={save}>导出进度</button>
 <label>导入进度 <input type="file" accept=".json,application/json" onChange={e=>{void load(e.target.files?.[0]);e.target.value=''}}/></label>
 <p role="status">{message}</p>
 {pending&&<><button onClick={async()=>{
  try{await restoreBackup(pending);set('');show('已恢复，正在重新打开课程。');setTimeout(()=>location.reload(),700)}
  catch(e){failure(e)}
 }}>确认恢复</button><button onClick={()=>{set('');show('已取消，进度未更改。')}}>取消</button></>}
 </details>
}

