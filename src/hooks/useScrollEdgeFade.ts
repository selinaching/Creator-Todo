import { useEffect, useRef } from 'react'
export function useScrollEdgeFade() {
 const ref=useRef<HTMLDivElement>(null)
 useEffect(()=>{const element=ref.current;if(!element)return
 const update=()=>{const max=Math.max(0,element.scrollWidth-element.clientWidth),rtl=getComputedStyle(element).direction==='rtl',position=Math.min(max,Math.max(0,rtl?-element.scrollLeft:element.scrollLeft));element.style.setProperty('--sef-left',max>1&&position>1?'36px':'0px');element.style.setProperty('--sef-right',max>1&&position<max-1?'36px':'0px')}
 element.classList.add('sef-js');update();element.addEventListener('scroll',update,{passive:true});const observer=new ResizeObserver(update);observer.observe(element);for(const child of element.children)observer.observe(child);window.addEventListener('resize',update)
 return()=>{element.removeEventListener('scroll',update);observer.disconnect();window.removeEventListener('resize',update);element.classList.remove('sef-js');element.style.removeProperty('--sef-left');element.style.removeProperty('--sef-right')}
 },[])
 return ref
}
