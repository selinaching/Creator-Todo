import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

/** App-only trail prevents a gesture from navigating out of the tool. */
export function SwipeBack() {
 const location = useLocation(), navigate = useNavigate()
 const trail = useRef<string[]>([]), previous = useRef(location.pathname)
 useEffect(() => {
  if (previous.current !== location.pathname) {
   if (trail.current[trail.current.length - 1] === location.pathname) trail.current.pop()
   else trail.current.push(previous.current)
   previous.current = location.pathname
  }
 }, [location.pathname])
 useEffect(() => {
  let start: {x:number;y:number;time:number}|null = null
  const begin = (event:TouchEvent) => {
   start = null
   if (event.touches.length !== 1 || ['/', '/calendar'].includes(location.pathname) || document.querySelector('[role="dialog"]')) return
   const target = event.target instanceof Element ? event.target : null
   if (target?.closest('input,textarea,select,button,a,[draggable="true"],[role="slider"],[contenteditable="true"]')) return
   for (let node=target;node && node!==document.body;node=node.parentElement) {
    if (node.scrollWidth > node.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(node).overflowX)) return
   }
   start={x:event.touches[0].clientX,y:event.touches[0].clientY,time:Date.now()}
  }
  const end = (event:TouchEvent) => {
   const origin=start;start=null
   if (!origin || !event.changedTouches[0]) return
   const dx=event.changedTouches[0].clientX-origin.x,dy=event.changedTouches[0].clientY-origin.y
   if(dx < -80 && Math.abs(dx)>Math.abs(dy)*2 && Date.now()-origin.time<800) {
    const parent=location.pathname==='/settings'?'/profile':location.pathname.startsWith('/projects/')?'/projects':'/'
    navigate(trail.current[trail.current.length - 1] ?? parent)
   }
  }
  const cancel=()=>{start=null}
  document.addEventListener('touchstart',begin,{passive:true});document.addEventListener('touchend',end,{passive:true});document.addEventListener('touchcancel',cancel)
  return()=>{document.removeEventListener('touchstart',begin);document.removeEventListener('touchend',end);document.removeEventListener('touchcancel',cancel)}
 },[location.pathname,navigate])
 return null
}
