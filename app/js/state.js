/* Trạng thái, lưu cục bộ, gộp khi nạp file, số liệu tiến độ.
   Mỗi giá trị có dấu thời gian riêng trong S.t để gộp: mục sửa sau thắng.
   Giữ nguyên khóa localStorage rrl-state, rrl-settings, rrl-bep.
   quiz (từ bản rrl-v16): câu trắc nghiệm đã làm, khóa "q:<tuần>-<mã>", để ôn tập ngắt quãng. Bản cũ không có thì coi như rỗng. */
import {emit,today,dayKey,toast} from "./util.js";

export const {STAGES,W,LAW,FACTS,SRC,REL}=window.RRL_DATA;
export const GL=window.RRL_GLOSS||{groups:[],items:[]};
export const KEY="rrl-state",SKEY="rrl-settings",BKEY="rrl-bep";

export const blank=()=>({v:1,done:{},rel:{},notes:{},days:{},quiz:{},cur:0,t:{}});
export const S=blank();
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(e){}
for(const k of ["done","rel","notes","days","quiz","t"])if(!S[k]||typeof S[k]!=="object"||Array.isArray(S[k]))S[k]={};
if(!(S.cur>=0&&S.cur<W.length))S.cur=0;

export const SET={model:"claude-sonnet-5-5",remTime:"20:00",remOn:false,theme:"auto",apiKey:"",lastNotified:"",limitUsd:"",rbCollapsed:false,detail:"vua"};
try{Object.assign(SET,JSON.parse(localStorage.getItem(SKEY)||"{}"))}catch(e){}
export const saveSet=()=>{try{localStorage.setItem(SKEY,JSON.stringify(SET))}catch(e){}};
if(typeof SET.apiKey!=="string")SET.apiKey="";
if(SET.rbCollapsed!==true)SET.rbCollapsed=false;   // dải lệnh (ribbon) đang gập
if(!["gon","vua","du"].includes(SET.detail))SET.detail="vua";   // mức chi tiết của bài: Gọn, Vừa, Đủ
if(!(+SET.limitUsd>0))SET.limitUsd="";   // hạn mức USD mỗi tháng của gia sư; rỗng = không giới hạn
// Dọn các mục của bản cũ (địa chỉ máy chủ, mã riêng, giờ đồng bộ): không còn dùng
{let old=false;for(const k of ["apiBase","token","lastSync","syncUrl","syncTok"])if(k in SET){delete SET[k];old=true}if(old)saveSet()}

export const bepBox={data:null};
try{bepBox.data=JSON.parse(localStorage.getItem(BKEY)||"null")}catch(e){}

export const flags={saveFailed:false};

export function saveLocal(){
 try{localStorage.setItem(KEY,JSON.stringify(S));flags.saveFailed=false;return true}
 catch(e){flags.saveFailed=true;return false}
}
export function persist(){
 if(!saveLocal())toast("Không lưu được trên máy này (bộ nhớ đầy?)");
 emit("persist");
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
 else if(kind==="day")S.days[id]=val;else if(kind==="cur")S.cur=val;else if(kind==="q"){S.quiz[id]=val;pruneQuiz()}
 if(kind==="d"&&val){const d=today();if(!S.days[d]){S.days[d]=1;S.t["day:"+d]=now}}
 persist();
 if(kind==="q")emit("quiz");else if(kind!=="n")emit("progress");
}
const isObj=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
/* Mã mục hợp lệ theo từng loại: chỉ nhận đúng dạng app tự sinh (tuần-việc, số mục, số tuần, ngày YYYY-MM-DD).
   Nhờ vậy file lạ không chèn được khóa như __proto__, constructor, hay hàng nghìn mục rác vào bộ nhớ. */
const BUCKET={d:"done",r:"rel",n:"notes",day:"days",q:"quiz"};
const NUM=/^(0|[1-9]\d?)$/;
const DAY=/^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const isDay=x=>typeof x==="string"&&DAY.test(x);
const OK_ID={
 d:id=>{const m=/^(0|[1-9]\d?)-(0|[1-9]\d?)$/.exec(id);return !!m&&+m[1]<W.length&&+m[2]<W[+m[1]][3].length},
 r:id=>NUM.test(id)&&+id<REL.length,
 n:id=>NUM.test(id)&&+id<W.length,
 day:id=>DAY.test(id),
 q:id=>{const m=/^(0|[1-9]\d?)-[0-9a-z]{1,8}$/.exec(id);return !!m&&+m[1]<W.length}};

/* ---------- Câu trắc nghiệm đã lưu (ôn tập) ----------
   Mỗi mục: q câu hỏi, o lựa chọn (2-6), a đáp án đúng, why giải thích, c lựa chọn lần gần nhất (-1: chưa có), ok lần gần nhất đúng,
   b hộp Leitner 1-5, due ngày đến hạn ôn (YYYY-MM-DD), h lịch sử [[ngày,1 đúng|0 sai]] tối đa 20 lần, at lúc lưu lần đầu (ms).
   Dọn mọi giá trị từ ngoài (file nhập, bộ nhớ bị sửa tay): chỉ giữ đúng trường, đúng kiểu, cắt độ dài; sai dạng thì bỏ cả mục. */
export const QMAX=300;
export function cleanQ(v){
 if(!isObj(v)||typeof v.q!=="string"||!Array.isArray(v.o)||v.o.length<2||v.o.length>6)return null;
 if(!v.o.every(x=>typeof x==="string"&&x.trim()))return null;
 const q=v.q.trim().slice(0,500),o=v.o.map(x=>x.trim().slice(0,300)),ix=x=>Number.isInteger(x)&&x>=0&&x<o.length;
 if(!q||!ix(v.a))return null;
 const h=(Array.isArray(v.h)?v.h:[]).filter(e=>Array.isArray(e)&&isDay(e[0])&&(e[1]===0||e[1]===1)).slice(-20).map(e=>[e[0],e[1]]);
 const at=typeof v.at==="number"&&isFinite(v.at)&&v.at>0?Math.min(Math.trunc(v.at),Date.now()):0;
 return {q,o,a:v.a,why:typeof v.why==="string"?v.why.trim().slice(0,800):"",c:ix(v.c)?v.c:-1,ok:v.ok===true,
  b:Number.isInteger(v.b)&&v.b>=1&&v.b<=5?v.b:1,due:isDay(v.due)?v.due:today(),h,at};
}
/* Giữ tối đa QMAX câu: bỏ câu lưu sớm nhất (cùng lúc thì theo mã, để hai máy gộp ra cùng một kết quả) */
export function pruneQuiz(){
 const ids=Object.keys(S.quiz);if(ids.length<=QMAX)return;
 ids.sort((x,y)=>S.quiz[y].at-S.quiz[x].at||(x<y?-1:1));
 for(const id of ids.slice(QMAX)){delete S.quiz[id];delete S.t["q:"+id]}
}
// Dữ liệu trên máy cũng được dọn một lần khi mở (bộ nhớ có thể bị sửa tay)
for(const id of Object.keys(S.quiz)){const v=OK_ID.q(id)&&cleanQ(S.quiz[id]);if(v)S.quiz[id]=v;else{delete S.quiz[id];delete S.t["q:"+id]}}
pruneQuiz();
/* File nhập có đúng dạng trạng thái không (cần có bảng dấu thời gian t) */
export const isState=x=>isObj(x)&&isObj(x.t);
/* Gộp bản khác (file nhập) vào S: mục có dấu thời gian mới hơn thắng.
   Kiểm tra kiểu từng mục; làm hai bước (kiểm tra hết rồi mới ghi) nên file lỗi không gộp dở dang.
   Trả về true nếu có gì đổi. */
export function merge(remote){
 if(!isState(remote))return false;
 const now=Date.now(),limit=now+5*60*1000,get=(b,id)=>isObj(remote[b])&&Object.hasOwn(remote[b],id)?remote[b][id]:undefined,ops=[];
 for(const k of Object.keys(remote.t)){
  let ts=remote.t[k];
  if(typeof ts!=="number"||!isFinite(ts))continue;
  if(ts>limit)ts=now;   // máy kia chạy giờ nhanh: hạ dấu thời gian về giờ hiện tại thay vì bỏ mục
  if(ts<=(Object.hasOwn(S.t,k)?S.t[k]:0))continue;
  const [kind,id]=split(k);
  if(k==="cur"){const v=+remote.cur;ops.push([k,ts,"cur","",Math.max(0,Math.min(W.length-1,isFinite(v)?Math.trunc(v):0))]);continue}
  // Object.hasOwn: "__proto__", "constructor"... không được rơi vào thuộc tính kế thừa của object
  if(!Object.hasOwn(BUCKET,kind)||!OK_ID[kind](id))continue;
  const b=BUCKET[kind],v=get(b,id);
  if(kind==="q"){const c=cleanQ(v);if(c)ops.push([k,ts,b,id,c]);continue}   // câu sai dạng: bỏ qua, không ghi
  ops.push([k,ts,b,id,kind==="n"?(typeof v==="string"?v.slice(0,20000):""):!!v]);
 }
 for(const [k,ts,b,id,v] of ops){if(b==="cur")S.cur=v;else S[b][id]=v;S.t[k]=ts}
 pruneQuiz();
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
