import {blankPlan,normalizePlan} from './core.mjs?v=1.2.0';

export const STORAGE_KEY='egitmen-pusulasi:workbook:1';
export const RECOVERY_KEY=STORAGE_KEY+':recovery-workspace';
export function emptyWorkbook(){const p=blankPlan();return {schemaVersion:1,plans:[p],activeId:p.id,checks:{},readUnits:{}};}
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
export function decodeWorkbook(text){
 const raw=JSON.parse(text);
 if(!object(raw)||!Array.isArray(raw.plans)||!raw.plans.length||raw.plans.length>30)throw Error('Çalışma alanının program listesi okunamadı.');
 if(raw.schemaVersion!==undefined&&raw.schemaVersion!==1)throw Error('Çalışma alanı sürümü bu uygulamadan daha yeni veya desteklenmiyor.');
 const ids=new Set();
 const plans=raw.plans.map(value=>{
  if(!object(value)||typeof value.id!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$/.test(value.id)||['constructor','prototype'].includes(value.id)||ids.has(value.id))throw Error('Program kimliği eksik, yinelenmiş veya geçersiz.');
  ids.add(value.id);return normalizePlan(value);
 });
 const checks={};
 for(const p of plans){
  const saved=object(raw.checks)&&Object.hasOwn(raw.checks,p.id)&&object(raw.checks[p.id])?raw.checks[p.id]:{};
  checks[p.id]={};
  for(const code of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){
   const row=object(saved[code])?saved[code]:{};
   checks[p.id][code]=Object.fromEntries([0,1,2,3,4].filter(i=>row[i]===true).map(i=>[i,true]));
  }
 }
 const readUnits=Object.fromEntries(Array.from({length:8},(_,i)=>'U'+String(i+1).padStart(2,'0')).filter(id=>object(raw.readUnits)&&raw.readUnits[id]===true).map(id=>[id,true]));
 return {schemaVersion:1,plans,activeId:ids.has(raw.activeId)?raw.activeId:plans[0].id,checks,readUnits};
}
export function loadWorkbook(storage){
 let raw;
 try{raw=storage.getItem(STORAGE_KEY);}catch{return {state:emptyWorkbook(),key:STORAGE_KEY,blocked:false,backup:null,notice:'Tarayıcı depolamasına erişilemiyor. Taslağınızı JSON olarak indirin.',available:false};}
 if(raw===null)return {state:emptyWorkbook(),key:STORAGE_KEY,blocked:false,backup:null,notice:'',available:true};
 try{return {state:decodeWorkbook(raw),key:STORAGE_KEY,blocked:false,backup:null,notice:'',available:true};}
 catch(error){
  let recovered;
  try{const copy=storage.getItem(RECOVERY_KEY);if(copy)recovered=decodeWorkbook(copy);}catch{}
  return {state:recovered||emptyWorkbook(),key:recovered?RECOVERY_KEY:STORAGE_KEY,blocked:!recovered,backup:raw,available:true,notice:recovered?'Önceki okunamayan kayıt korunuyor. Ayrı çalışma alanındaki taslağınız açıldı.':`Kayıt okunamadı; üzerine yazılmadı. ${error instanceof SyntaxError?'Kayıt biçimi okunamıyor.':error.message} Geçici taslağınızı indirin veya ayrı bir çalışma alanına kaydedin.`};
 }
}
export function writeWorkbook(storage,info,state){
 if(info.blocked)return false;
 try{storage.setItem(info.key,JSON.stringify(state));return true;}catch{return false;}
}
export function saveRecoveryWorkspace(storage,info,state){
 if(!info.blocked||info.backup===null)throw Error('Ayrı kayıt açmayı gerektiren bir kurtarma durumu yok.');
 storage.setItem(RECOVERY_KEY,JSON.stringify(state));
 return {...info,key:RECOVERY_KEY,blocked:false,notice:'Önceki okunamayan kayıt korunuyor. Geçici taslak ayrı çalışma alanına kaydedildi.'};
}
