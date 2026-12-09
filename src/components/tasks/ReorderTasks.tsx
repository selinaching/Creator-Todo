import { useLayoutEffect, useRef, useState } from 'react'
import type { Project, Task } from '../../types'
import { TaskCard } from '../cards/TaskCard'
export function ReorderTasks({ tasks, projects, onToggle, onOpen }: { tasks: Task[]; projects: Project[]; onToggle:(id:string)=>void; onOpen:(id:string)=>void }) {
 const [order,setOrder]=useState<string[]>([])
 const root=useRef<HTMLDivElement>(null), previous=useRef(new Map<string,number>()), dragged=useRef<string|null>(null)
 const sorted=[...tasks].sort((a,b)=>Number(a.status==='completed')-Number(b.status==='completed') || (order.indexOf(a.id)<0?999:order.indexOf(a.id))-(order.indexOf(b.id)<0?999:order.indexOf(b.id)))
 useLayoutEffect(()=>{const next=new Map<string,number>(); root.current?.querySelectorAll<HTMLElement>('[data-task-id]').forEach(el=>{const id=el.dataset.taskId!, top=el.getBoundingClientRect().top, old=previous.current.get(id);next.set(id,top);if(old!==undefined&&old!==top&&!matchMedia('(prefers-reduced-motion: reduce)').matches)el.animate([{transform:`translateY(${old-top}px)`},{transform:'translateY(0)'}],{duration:420,easing:'cubic-bezier(.16,1,.3,1)'})});previous.current=next})
 const move=(id:string, direction:number)=>{const ids=sorted.map(t=>t.id),i=ids.indexOf(id),j=i+direction;if(j<0||j>=ids.length)return;[ids[i],ids[j]]=[ids[j],ids[i]];setOrder(ids)}
 return <div ref={root} className="t-todo-reorder space-y-2">{sorted.map(task=><div key={task.id} data-task-id={task.id} className="relative" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const ids=sorted.map(t=>t.id),from=ids.indexOf(dragged.current??''),to=ids.indexOf(task.id);if(from>=0){ids.splice(to,0,ids.splice(from,1)[0]);setOrder(ids)}}}><TaskCard task={task} project={projects.find(p=>p.id===task.projectId)} onToggle={onToggle} onClick={()=>onOpen(task.projectId)}/><button type="button" draggable onDragStart={()=>{dragged.current=task.id}} onKeyDown={e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();move(task.id,e.key==='ArrowUp'?-1:1)}}} onClick={()=>move(task.id,-1)} className="reorder-handle" aria-label={`调整${task.title}顺序，点击上移或使用上下方向键`}>⠿</button></div>)}</div>
}
