/* Trạng thái, lưu cục bộ, gộp giữa các máy, số liệu tiến độ.
   Mỗi giá trị có dấu thời gian riêng trong S.t để gộp: mục sửa sau thắng.
   Giữ nguyên khóa localStorage rrl-state, rrl-settings, rrl-bep. */
import {emit,today,dayKey,toast} from "./util.js";

export const {STAGES,W,LAW,FACTS,SRC,REL}=window.RRL_DATA;
export const GL=window.RRL_GLOSS||{groups:[],items:[]};
export const KEY="rrl-state",SKEY="rrl-settings",BKEY="rrl-bep";

export const blank=()=>({v:1,done:{},rel:{},notes:{},days:{},cur:0,t:{}});
export const S=blank();
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(e){}
for(const k of ["done","rel","notes","days","t"])if(!S[k]||typeof S[k]!=="object"||Array.isArray(S[k]))S[k]={};
if(!(S.cur>=0&&S.cur<W.length))S.cur=0;

export const SET={model:"claude-sonnet-5-5",remTime:"20:00",remOn:false,theme:"auto",apiBase:"",token:"",lastSync:0,lastNotified:""};
try{Object.assign(SET,JSON.parse(localStorage.getItem(SKEY)||"{}"))}catch(e){}
export const saveSet=()=>{try{localStorage.setItem(SKEY,JSON.stringify(SET))}catch(e){}};
// Bản cũ từng lưu khóa API trên máy: xóa đi, khóa giờ chỉ nằm trên máy chủ
if("apiKey" in SET||"syncUrl" in SET||"syncTok" in SET){delete SET.apiKey;delete SET.syncUrl;delete SET.syncTok;saveSet()}

export const bepBox={data:null};
try{bepBox.data=JSON.parse(localStorage.getItem(BKEY)||"null")}catch(e){}

export const flags={saveFailed:false,pendingSync:false};

export function saveLocal(){
 try{localStorage.setItem(KEY,JSON.stringify(S));flags.saveFailed=false;return true}
 catch(e){flags.saveFailed=true;return false}
}
export function persist(){
 if(!saveLocal())toast("Không lưu được trên máy này (bộ nhớ đầy?)");
 flags.pendingSync=true;emit("persist");
}
export function resetState(){
 for(const k of Object.keys(S))delete S[k];
 Object.assign(S,blank());saveLocal();
}

const split=key=>{const i=key.indexOf(":");return i<0?[key,""]:[key.slice(0,i),key.slice(i+1)]};
export function setVal(key,val){
 const now=Date.now();S.t[key]=now;
 const [kind,id]=split(key);
 if(kind==="d")S.done[id]=val;else if(kind==="r")S.rel[id]=val;else if(kind==="n")S.notes[id]=val;
 else if(kind==="day")S.days[id]=val;else if(kind==="cur")S.cur=val;
 if(kind==="d"&&val){const d=today();if(!S.days[d]){S.days[d]=1;S.t["day:"+d]=now}}
 persist();
 if(kind!=="n")emit("progress");
}
const isObj=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const BAD_ID=new Set(["__proto__","constructor","prototype"]);
/* File hoặc phản hồi có đúng dạng trạng thái không (cần có bảng dấu thời gian t) */
export const isState=x=>isObj(x)&&isObj(x.t);
/* Gộp bản khác (máy chủ, file nhập) vào S: mục có dấu thời gian mới hơn thắng.
   Kiểm tra kiểu như Worker; làm hai bước (kiểm tra hết rồi mới ghi) nên file lỗi không gộp dở dang.
   Trả về true nếu có gì đổi. */
export function merge(remote){
 if(!isState(remote))return false;
 const limit=Date.now()+5*60*1000,get=(b,id)=>isObj(remote[b])&&Object.hasOwn(remote[b],id)?remote[b][id]:undefined,ops=[];
 for(const k of Object.keys(remote.t)){
  const ts=remote.t[k];
  if(typeof ts!=="number"||!isFinite(ts)||ts>limit||ts<=(Object.hasOwn(S.t,k)?S.t[k]:0))continue;
  const [kind,id]=split(k);
  if(kind==="cur"){const v=+remote.cur;ops.push([k,ts,"cur","",Math.max(0,Math.min(W.length-1,isFinite(v)?Math.trunc(v):0))]);continue}
  const b={d:"done",r:"rel",n:"notes",day:"days"}[kind];
  if(!b||!id||id.length>40||BAD_ID.has(id))continue;
  const v=get(b,id);
  ops.push([k,ts,b,id,kind==="n"?String(v??"").slice(0,20000):!!v]);
 }
 for(const [k,ts,b,id,v] of ops){if(b==="cur")S.cur=v;else S[b][id]=v;S.t[k]=ts}
 return ops.length>0;
}

/* ---------- Số liệu tiến độ (chỉ tính toán, không vẽ) ---------- */
export const TOTAL=W.reduce((a,w)=>a+w[3].length,0);
export const wDone=w=>w[3].filter((_,i)=>S.done[w[1]+"-"+i]).length;
export const weekFull=w=>wDone(w)===w[3].length;
export const allDone=()=>W.reduce((a,w)=>a+wDone(w),0);
export const pct=()=>Math.round(allDone()/TOTAL*100);
export const relN=()=>REL.filter((_,i)=>S.rel[i]).length;
export const released=()=>relN()===REL.length;
export const stageWeeks=k=>W.filter(w=>w[0]===k);
export function streak(){
 let n=0;const d=new Date();
 if(!S.days[dayKey(d)])d.setDate(d.getDate()-1);
 while(S.days[dayKey(d)]){n++;d.setDate(d.getDate()-1)}
 return n;
}
