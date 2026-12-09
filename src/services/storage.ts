import { createJSONStorage, type StateStorage } from 'zustand/middleware'
function database():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const request=indexedDB.open('creatorflow-durable',1);request.onupgradeneeded=()=>request.result.createObjectStore('state');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)})}
async function backup(name:string,value?:string,remove=false){const db=await database();try{return await new Promise<string|null>((resolve,reject)=>{const transaction=db.transaction('state',value!==undefined||remove?'readwrite':'readonly'),store=transaction.objectStore('state');const request=remove?store.delete(name):value!==undefined?store.put(value,name):store.get(name);transaction.oncomplete=()=>resolve(typeof request.result==='string'?request.result:null);transaction.onerror=()=>reject(transaction.error);transaction.onabort=()=>reject(transaction.error)})}finally{db.close()}}
export const browserStorage:StateStorage={
 getItem:async name=>{let value:string|null=null;try{value=localStorage.getItem(name)}catch{};if(value!==null)return value;try{return await backup(name)}catch{window.dispatchEvent(new CustomEvent('creatorflow-storage-error'));return null}},
 setItem:async(name,value)=>{let local=false;try{localStorage.setItem(name,value);local=true}catch{};try{await backup(name,value);if(!local){try{localStorage.removeItem(name)}catch{}}}catch(error){if(!local){window.dispatchEvent(new CustomEvent('creatorflow-storage-error'));throw error}}},
 removeItem:async name=>{localStorage.removeItem(name);await backup(name,undefined,true)},
}
export const appStorage=createJSONStorage(()=>browserStorage)
export const STORAGE_KEY='creatorflow-app-v1'
