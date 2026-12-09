import { createPortal } from 'react-dom'
import { useEffect, useState } from 'react'
export function ListeningPanel({ duration }: {duration: string}) {
 const [levels,setLevels]=useState<number[]>(Array(25).fill(3)),[status,setStatus]=useState('正在连接麦克风…')
 useEffect(()=>{let disposed=false, stream:MediaStream|undefined, context:AudioContext|undefined, frame=0
 const stop=()=>{cancelAnimationFrame(frame);stream?.getTracks().forEach(t=>t.stop());void context?.close()}
 void (async()=>{try{stream=await navigator.mediaDevices.getUserMedia({audio:true});if(disposed){stop();return}context=new AudioContext();await context.resume();if(disposed){stop();return}const analyser=context.createAnalyser();analyser.fftSize=256;context.createMediaStreamSource(stream).connect(analyser);const data=new Uint8Array(analyser.frequencyBinCount);setStatus('我正在听，请说话');const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const draw=()=>{if(disposed)return;analyser.getByteFrequencyData(data);if(!reduced)setLevels(Array.from({length:25},(_,i)=>3+Math.min(38,data[i+2]/255*44)));frame=requestAnimationFrame(draw)};draw()
 }catch{if(!disposed)setStatus('无法使用麦克风，请检查权限')}})();return()=>{disposed=true;stop()}},[])
 return createPortal(<div className="listening-panel" role="status"><p>{status}</p><span className="listening-hint">松开发送 上滑取消</span><div className="voice-wave" aria-hidden="true">{levels.map((height,i)=><i key={i} style={{height,opacity:.3+.7*(1-Math.abs(i-12)/13)}}/>)}</div><small>{duration}</small></div>, document.body)
}
