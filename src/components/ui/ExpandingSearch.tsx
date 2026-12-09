import { useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { useNavigate } from 'react-router-dom'
export function ExpandingSearch(){
 const [expanded,setExpanded]=useState(true),[query,setQuery]=useState(''), form=useRef<HTMLFormElement>(null),input=useRef<HTMLInputElement>(null)
 const projects=useAppStore(s=>s.projects),navigate=useNavigate()
 useEffect(()=>setExpanded(false),[])
 const change=(open:boolean)=>{const el=form.current;if(!el)return;const start=el.getBoundingClientRect().width;setExpanded(open);const end=open?200:36;if(!matchMedia('(prefers-reduced-motion: reduce)').matches)el.animate([{width:`${start}px`},{width:`${end}px`}],{duration:320,easing:'cubic-bezier(.22,1,.36,1)'});if(open)requestAnimationFrame(()=>input.current?.focus())}
 const results=query.trim()?projects.filter(p=>`${p.brand} ${p.product}`.toLowerCase().includes(query.trim().toLowerCase())):[]
 return <form ref={form} role="search" className={`expanding-search ${expanded?'expanded':''}`} onSubmit={e=>{e.preventDefault();if(results[0])navigate(`/projects/${results[0].id}`)}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)&&!query)change(false)}}><button type="button" aria-label="搜索项目" onClick={()=>change(true)}><Search size={17}/></button><input ref={input} type="search" aria-label="搜索品牌或产品" placeholder="搜索品牌或产品" value={query} onChange={e=>setQuery(e.target.value)} tabIndex={expanded?0:-1} onKeyDown={e=>{if(e.key==='Escape'&&!e.nativeEvent.isComposing){setQuery('');change(false)}}}/>{expanded&&query&&<div className="search-results">{results.length?results.map(p=><button type="button" key={p.id} onClick={()=>{navigate(`/projects/${p.id}`);setQuery('');change(false)}}>{p.brand} · {p.product}</button>):<p>没有找到相关项目</p>}</div>}</form>
}
