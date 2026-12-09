import { create } from 'zustand'
import { useAppStore } from '../store/useAppStore'
const FILE = 'creatorflow.encrypted.json', CONFIG = 'creatorflow-sync-device', META = 'creatorflow-sync-meta'
type Config = { token: string; gist: string; password: string }
type Snapshot = { projects: any[]; tasks: any[]; settings: any; deleted: Record<string,number>; settingsTime: number }
export const useSyncStatus = create<{message:string;busy:boolean;connected:boolean;backupBytes?:number}>(()=>({message:'仅保存在此设备',busy:false,connected:false}))
let config:Config|null=null, applying=false, timer:ReturnType<typeof setTimeout>, running=false
let meta:{deleted:Record<string,number>;settingsTime:number} = {deleted:{},settingsTime:0}
const bytes=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const b64=(b:Uint8Array)=>{let text='';for(let i=0;i<b.length;i+=32768)text+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(text)}
async function key(password:string,salt:Uint8Array){const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt:new Uint8Array(salt).buffer,iterations:210000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
export async function encrypt(value:Snapshot,password:string){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(password,salt),new TextEncoder().encode(JSON.stringify(value)));return JSON.stringify({version:1,salt:b64(salt),iv:b64(iv),data:b64(new Uint8Array(data))})}
export async function decrypt(value:string,password:string):Promise<Snapshot>{const envelope=JSON.parse(value);if(envelope.version!==1)throw Error('不支持的同步格式');const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(envelope.iv)},await key(password,bytes(envelope.salt)),bytes(envelope.data));const data=JSON.parse(new TextDecoder().decode(raw));if(!Array.isArray(data.projects)||!Array.isArray(data.tasks)||!data.settings||!data.deleted)throw Error('云端数据格式不正确');return data}
function snapshot():Snapshot{const {projects,tasks,settings}=useAppStore.getState();return {projects,tasks,settings,...meta}}
export function mergeSnapshots(a:Snapshot,b:Snapshot):Snapshot{const deleted={...a.deleted};for(const [id,time] of Object.entries(b.deleted))deleted[id]=Math.max(time,deleted[id]||0)
 const rows=(type:'projects'|'tasks')=>{const map=new Map<string,any>();for(const row of [...a[type],...b[type]]){if(!row.id||!row.updatedAt)throw Error('同步数据缺少版本信息');const old=map.get(row.id);if(!old||row.updatedAt>old.updatedAt||(row.updatedAt===old.updatedAt&&JSON.stringify(row)>JSON.stringify(old)))map.set(row.id,row)}return [...map.values()].filter(r=>!deleted[`${type}:${r.id}`]||Date.parse(r.updatedAt)>deleted[`${type}:${r.id}`])}
 const projects=rows('projects'),ids=new Set(projects.map(p=>p.id));return {projects,tasks:rows('tasks').filter(t=>ids.has(t.projectId)),settings:a.settingsTime>=b.settingsTime?a.settings:b.settings,settingsTime:Math.max(a.settingsTime,b.settingsTime),deleted}}
async function networkFetch(url:string, init:RequestInit, stage:string){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),25000)
 try {const response=await fetch(url,{...init,signal:controller.signal});return response}
 catch(error){throw Error(`${stage}${controller.signal.aborted?'超时':'网络连接失败'}。请切换 Wi-Fi/蜂窝网络后重试；本机数据已保留${init.method==='PATCH'||init.method==='POST'?'，云端写入结果需联网后确认':''}`)}
 finally{clearTimeout(timeout)}
}
async function request(path:string,init:RequestInit={}){if(!config)throw Error('请先配置同步');const response=await networkFetch(`https://api.github.com${path}`,{...init,headers:{Accept:'application/vnd.github+json',Authorization:`Bearer ${config.token}`,'Content-Type':'application/json',...init.headers}},init.method==='PATCH'?'上传 GitHub':init.method==='POST'?'创建 GitHub 备份':'读取 GitHub');if(!response.ok)throw Error(response.status===401?'Token 无效或已过期':response.status===403?'权限不足或请求过于频繁':response.status===404?'找不到 Gist，请检查 ID 与权限':`同步失败（${response.status}）`);return response}
let remoteCache:{config:Config;revision:string;data:Snapshot}|null=null
function canonical(value:any):string { if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';return JSON.stringify(value) }
export function sameSnapshot(a:Snapshot,b:Snapshot){return canonical({...a,projects:[...a.projects].sort((x,y)=>x.id.localeCompare(y.id)),tasks:[...a.tasks].sort((x,y)=>x.id.localeCompare(y.id))})===canonical({...b,projects:[...b.projects].sort((x,y)=>x.id.localeCompare(y.id)),tasks:[...b.tasks].sort((x,y)=>x.id.localeCompare(y.id))})}
async function read(version?:string){
 const response=await request(`/gists/${config!.gist}${version?`/${version}`:''}`),gist=await response.json()
 const revision=gist.history?.[0]?.version
 if(!version&&revision&&remoteCache?.config===config&&remoteCache.revision===revision)return {data:remoteCache.data,revision}
 const file=gist.files?.[FILE]
 if(!file)throw Error('此 Gist 中缺少 CreatorFlow 备份文件，请检查 Gist ID；本机数据未改动')
 let content=file.content
 if(file.truncated||typeof content!=='string'){
  const url=new URL(file.raw_url)
  if(url.protocol!=='https:'||url.hostname!=='gist.githubusercontent.com'||url.username||url.password)throw Error('备份下载地址不正确')
  // Raw Gist receives no token. The file contains ciphertext only.
  const raw=await networkFetch(url.href,{cache:'no-store',credentials:'omit'},'下载加密备份')
  if(!raw.ok)throw Error('云端备份下载失败，请稍后重试')
  content=await raw.text()
 }
 if(typeof content!=='string'||!content.trim())throw Error('备份内容为空')
 useSyncStatus.setState({backupBytes:new TextEncoder().encode(content).byteLength})
 let data:Snapshot
 try{data=await decrypt(content,config!.password)}catch{throw Error('备份无法解密：请检查加密口令，或备份文件是否被修改；本机数据已保留')}
 if(!version&&revision&&config)remoteCache={config,revision,data}
 return {data,revision}
}
function apply(data:Snapshot){applying=true;try{meta={deleted:data.deleted,settingsTime:data.settingsTime};localStorage.setItem(META,JSON.stringify(meta));useAppStore.setState({projects:data.projects,tasks:data.tasks,settings:data.settings})}finally{applying=false}}
export async function syncNow(){
 if(!config||running)return false
 clearTimeout(timer);running=true;useSyncStatus.setState({busy:true,message:'正在检查云端更新…'})
 try{
  const remote=await read(),merged=mergeSnapshots(snapshot(),remote.data)
  if(!sameSnapshot(merged,remote.data)){
   useSyncStatus.setState({message:'正在上传更改…'})
   const payload=await encrypt(merged,config.password)
   // Revision check only: do not download/decrypt the raw backup twice.
   const latest=await (await request(`/gists/${config.gist}`)).json()
   if(latest.history?.[0]?.version!==remote.revision)throw Error('另一台设备正在修改，请稍后重试')
   const response=await request(`/gists/${config.gist}`,{method:'PATCH',body:JSON.stringify({files:{[FILE]:{content:payload}}})})
   const uploaded=await response.json(),revision=uploaded.history?.[0]?.version
   remoteCache=revision?{config,revision,data:merged}:null
  }
  const current=snapshot(),next=mergeSnapshots(current,merged)
  if(!sameSnapshot(current,next))apply(next)
  if(!sameSnapshot(next,merged))timer=setTimeout(()=>void syncNow(),1800)
  useSyncStatus.setState({message:`已同步 · ${new Date().toLocaleTimeString()}`});return true
 }catch(error){useSyncStatus.setState({message:error instanceof Error?error.message:'同步失败，本机数据已保留'});return false}
 finally{running=false;useSyncStatus.setState({busy:false})}
}
export async function connectSync(next:Config,createNew:boolean){
 if(running)throw Error('请等待当前同步完成')
 if(next.password.length<12||!next.token.trim())throw Error('请填写 Token，并使用至少 12 位的加密口令')
 const previous=config;config={...next,token:next.token.trim(),gist:next.gist.trim()};remoteCache=null;running=true
 useSyncStatus.setState({busy:true})
 try{
  if(createNew){const response=await request('/gists',{method:'POST',body:JSON.stringify({public:false,description:'CreatorFlow encrypted backup',files:{[FILE]:{content:await encrypt(snapshot(),next.password)}}})});config.gist=(await response.json()).id}
  else{
   if(!/^[a-f0-9]+$/i.test(config.gist))throw Error('请填写有效的 Gist ID')
   const remote=await read()
   // Recovery is pull-only: never merge fresh defaults or upload on connection.
   const {browserStorage}=await import('./storage')
   await browserStorage.setItem('creatorflow-before-sync',JSON.stringify(snapshot()))
   apply(remote.data)
  }
  localStorage.setItem(CONFIG,JSON.stringify(config));useSyncStatus.setState({connected:true,message:createNew?'云端备份已创建':'已从云端恢复，未上传覆盖云端'})
  return config.gist
 }catch(e){config=previous;throw e}finally{running=false;useSyncStatus.setState({busy:false})}
}
export async function cloudHistory():Promise<{version:string;committed_at:string}[]>{if(!config)throw Error('请先连接同步');return (await request(`/gists/${config.gist}/commits?per_page=20`)).json()}
export async function restoreCloud(version?:string){
 if(!config||running)return
 if(version&&!/^[a-f0-9]+$/i.test(version))throw Error('历史版本无效')
 running=true;clearTimeout(timer);useSyncStatus.setState({busy:true})
 try{remoteCache=null;const remote=await read(version);const {browserStorage}=await import('./storage');await browserStorage.setItem('creatorflow-before-sync',JSON.stringify(snapshot()));apply(remote.data);useSyncStatus.setState({message:'已恢复云端数据，本机恢复前数据已备份；未修改云端'})}
 finally{running=false;useSyncStatus.setState({busy:false})}
}

export function disconnectSync(){if(running)throw Error('请等待同步完成');config=null;localStorage.removeItem(CONFIG);useSyncStatus.setState({connected:false,message:'同步已关闭，本机数据保留'})}
export function currentGist(){return config?.gist??''}
let started=false
export function startSync(){if(started)return;started=true;window.addEventListener('creatorflow-storage-error',()=>useSyncStatus.setState({message:'设备存储失败，请立即导出备份；不要刷新页面'}));try{config=JSON.parse(localStorage.getItem(CONFIG)||'null');meta=JSON.parse(localStorage.getItem(META)||'null')||meta}catch{config=null}useSyncStatus.setState({connected:!!config});useAppStore.subscribe((state,old)=>{if(applying)return;const time=Date.now();for(const type of ['projects','tasks'] as const){const ids=new Set(state[type].map(r=>r.id));for(const row of old[type])if(!ids.has(row.id))meta.deleted[`${type}:${row.id}`]=time}if(state.settings!==old.settings)meta.settingsTime=time;localStorage.setItem(META,JSON.stringify(meta));if(config){useSyncStatus.setState({message:'更改已保存在本机，等待同步'});clearTimeout(timer);timer=setTimeout(()=>void syncNow(),1800)}});window.addEventListener('online',()=>void syncNow());document.addEventListener('visibilitychange',()=>{if(!document.hidden)void syncNow()});if(config)void syncNow()}
