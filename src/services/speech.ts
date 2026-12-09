type Recognition = {lang:string;continuous:boolean;interimResults:boolean;onresult:((e:any)=>void)|null;onerror:((e:any)=>void)|null;onend:(()=>void)|null;start:()=>void;stop:()=>void;abort:()=>void}
export function startSpeech(){
 const Constructor=(window as unknown as {SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition}).SpeechRecognition ?? (window as unknown as {webkitSpeechRecognition?:new()=>Recognition}).webkitSpeechRecognition
 if(!Constructor)throw Error('此浏览器不支持语音识别，请使用键盘听写')
 const recognition=new Constructor();recognition.lang='zh-CN';recognition.continuous=true;recognition.interimResults=true
 let text='',error='',settled=false,resolve!:(text:string)=>void,reject!:(error:Error)=>void,timer:ReturnType<typeof setTimeout>|undefined
 const result=new Promise<string>((yes,no)=>{resolve=yes;reject=no});void result.catch(()=>{})
 const finish=()=>{if(settled)return;settled=true;clearTimeout(timer);recognition.onresult=null;recognition.onerror=null;recognition.onend=null;if(error)reject(Error(error));else resolve(text.trim())}
 recognition.onresult=e=>{text=Array.from(e.results as ArrayLike<any>,row=>row[0]?.transcript??'').join('')}
 recognition.onerror=e=>{error=({ 'not-allowed':'麦克风或语音识别权限未允许，请使用键盘听写','service-not-allowed':'浏览器语音服务不可用，请使用键盘听写','network':'语音服务网络连接失败，请使用键盘听写','no-speech':'没有识别到说话，请重试','audio-capture':'无法获取麦克风声音' } as Record<string,string>)[e.error]??'语音识别失败，请重试或使用键盘听写';finish()}
 recognition.onend=finish
 try{recognition.start()}catch{recognition.abort();throw Error('无法启动语音识别，请使用键盘听写')}
 return {stop:()=>{if(!settled){timer=setTimeout(()=>{recognition.abort();finish()},5000);try{recognition.stop()}catch{finish()}}return result},cancel:()=>{error='';text='';recognition.abort();finish()}}
}
