/* Kết nối máy chủ (giao thức /ai /sync /bep /health giữ nguyên), đồng bộ, chip mạng, bảng mã BEP, service worker */
import {S,SET,saveSet,merge,flags,saveLocal,bepBox,BKEY} from "./state.js";
import {$,on,emit,toast} from "./util.js";

export const apiBase=()=>(SET.apiBase||(window.RRL_CONFIG&&window.RRL_CONFIG.api)||"").replace(/\/+$/,"");
export const connected=()=>!!(apiBase()&&SET.token);
/* Địa chỉ máy chủ hợp lệ: https://, hoặc http://localhost / 127.0.0.1 (có thể kèm cổng, đường dẫn) */
export const okUrl=u=>/^https:\/\/[^\s\/]+/i.test(u)||/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(u);

/* Mọi yêu cầu tới máy chủ có hạn chót, tránh treo vô hạn. stream: chỉ hạn chót tới khi có phản hồi đầu. */
const TIMEOUT=30000;
function limit(ms,stream){
 if(!stream&&typeof AbortSignal!=="undefined"&&AbortSignal.timeout)return {signal:AbortSignal.timeout(ms),done(){}};
 const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);
 return {signal:c.signal,done:()=>clearTimeout(t)};
}
/* Lỗi do mạng hoặc quá hạn (không phải máy chủ báo lỗi) */
export const isNetErr=e=>e instanceof TypeError||(e&&(e.name==="TimeoutError"||e.name==="AbortError"));
export async function api(path,opt={}){
 const {stream,...o}=opt,lim=limit(TIMEOUT,stream);let res;
 try{res=await fetch(apiBase()+path,{...o,signal:lim.signal,cache:"no-store",headers:{"content-type":"application/json",authorization:"Bearer "+SET.token,...(o.headers||{})}})}
 catch(e){lim.done();throw isNetErr(e)?Object.assign(new TypeError("Máy chủ không trả lời"),{timeout:true}):e}
 if(stream)lim.done();
 if(!res.ok){let j={};try{j=await res.json()}catch(e){}
  throw Object.assign(new Error(j.message||j.error||("HTTP "+res.status)),{status:res.status,code:j.error})}
 return res;
}

/* ---------- Chip trạng thái mạng: chữ + hình (tròn đặc, tròn rỗng, tam giác), không chỉ màu ---------- */
const CHIP={
 local:["local","dot","Đã lưu trên máy","Đã lưu"],
 ok:["ok","dot","Đã đồng bộ","Đã đồng bộ"],
 pending:["warn","ring","Chờ đồng bộ","Chờ đồng bộ"],
 busy:["busy","ring","Đang đồng bộ…","Đang đồng bộ…"],
 error:["danger","tri","Chưa đồng bộ được","Lỗi đồng bộ"],
 offline:["warn","tri","Không có mạng, tiến độ vẫn lưu trên máy","Không có mạng"],
 skew:["warn","tri","Đồng hồ máy bị lệch, kiểm tra giờ của máy","Đồng hồ lệch"]};
const LOUD=new Set(["error","offline","skew"]);
let skewed=false,lastK="";
/* Chip không tự đọc to; vùng #netLive chỉ báo khi lỗi, mất mạng, lệch đồng hồ hoặc vừa hồi phục */
export function paintNet(force){
 const k=!navigator.onLine?"offline":force||(connected()?(flags.pendingSync?"pending":skewed?"skew":"ok"):"local");
 const [s,g,long,short]=CHIP[k],n=$("#net");
 n.dataset.s=s;n.dataset.g=g;
 $(".pill-long",n).textContent=long;$(".pill-short",n).textContent=short;
 if(k!==lastK){
  const live=$("#netLive");
  if(live)live.textContent=LOUD.has(k)?long:(LOUD.has(lastK)&&(k==="ok"||k==="local")?"Đã kết nối lại, "+long:"");
  lastK=k;
 }
}

export const syncInfo={msg:""};
const setMsg=t=>{syncInfo.msg=t;emit("syncmsg")};

/* ---------- Đồng bộ ---------- */
let syncT,syncing=false,again=false;
export let swReg=null;
async function regBgSync(){try{if(swReg&&swReg.sync)await swReg.sync.register("rrl-sync")}catch(e){}}
export function scheduleSync(){paintNet();clearTimeout(syncT);syncT=setTimeout(sync,1500)}
export async function sync(manual){
 if(syncing){again=true;return}
 if(!connected()){paintNet();if(manual)setMsg("Chưa kết nối máy chủ. Mở mục Kết nối máy chủ ở trên và nhập địa chỉ cùng mã riêng.");return}
 if(!navigator.onLine){paintNet();regBgSync();return}
 syncing=true;again=false;paintNet("busy");
 try{
  // Máy chủ gộp bản gửi lên với bản đang lưu rồi trả về bản đã gộp
  const res=await api("/sync",{method:"PUT",body:JSON.stringify({app:"revit-residence-lab",updated:Date.now(),state:S})});
  const doc=await res.json();
  if(merge(doc.state)){saveLocal();emit("reload");emit("meta")}
  flags.pendingSync=again;SET.lastSync=Date.now();saveSet();
  // Máy chủ bỏ qua mục có dấu thời gian ở tương lai (>5 phút): báo để người dùng chỉnh giờ máy
  skewed=typeof doc.updated==="number"&&Math.abs(doc.updated-Date.now())>5*60*1000;
  if(skewed)setMsg("Đồng hồ máy bị lệch, kiểm tra giờ của máy. Các thay đổi gần đây có thể chưa được máy chủ nhận.");
  else setMsg("Đồng bộ lần cuối: "+new Date(SET.lastSync).toLocaleString("vi-VN"));
  paintNet();if(manual)toast(skewed?"Đồng hồ máy bị lệch, kiểm tra giờ của máy":"Đã đồng bộ");
 }catch(err){
  const why=err.status===401?"mã riêng không đúng":err.code==="kv_write_failed"?"hôm nay đã hết lượt lưu miễn phí, mai (sau 7 giờ sáng) app tự đồng bộ tiếp":isNetErr(err)?"máy chủ không trả lời":err.message;
  paintNet("error");setMsg("Lỗi đồng bộ: "+why+". Dữ liệu vẫn an toàn trên máy, app sẽ thử lại.");
 }finally{syncing=false}
 if(again)scheduleSync();
}
export function lastSyncText(){return SET.lastSync?"Đồng bộ lần cuối: "+new Date(SET.lastSync).toLocaleString("vi-VN"):""}

export function initSync(){
 on("persist",scheduleSync);
 window.addEventListener("online",()=>{paintNet();sync()});
 window.addEventListener("offline",()=>paintNet());
 document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"){sync();emit("visible")}});
 setInterval(()=>{if(document.visibilityState==="visible")sync()},5*60*1000);
 paintNet();
}
export async function registerSW(){
 if(!("serviceWorker" in navigator)||location.protocol==="file:")return;
 navigator.serviceWorker.addEventListener("message",e=>{if(e.data?.type==="sync")sync()});
 try{swReg=await navigator.serviceWorker.register("sw.js");swReg=await navigator.serviceWorker.ready}catch(e){}
}

/* ---------- Kiểm tra địa chỉ máy chủ và mã riêng ---------- */
export const MSG={
 offline:"Không có mạng. Lần nhập mã đầu tiên cần mạng để xác nhận.",
 unreachable:"Không kết nối được tới máy chủ. Thử lại sau ít phút, hoặc báo người cài đặt.",
 badToken:"Mã chưa đúng. Kiểm tra lại: mã phân biệt chữ hoa thường và không có khoảng trắng."};
const fail=(kind,msg)=>Object.assign(new Error(msg),{kind});
const netFail=()=>navigator.onLine?fail("unreachable",MSG.unreachable):fail("offline",MSG.offline);
/* Trả về bảng mã BEP (hoặc null nếu máy chủ chưa có). Ném lỗi có .kind: offline, unreachable, token, setup, http */
export async function verify(u,tok){
 let h;
 try{h=await (await fetch(u+"/health",{cache:"no-store",signal:limit(TIMEOUT).signal})).json()}catch(err){throw netFail()}
 const miss=[!h.ai&&"khóa Claude (bước 8)",!h.token&&"mã riêng APP_TOKEN (bước 8)",!h.kv&&"kho lưu KV (bước 9)"].filter(Boolean);
 if(miss.length)throw fail("setup","Máy chủ chạy nhưng chưa cài xong: thiếu "+miss.join(", ")+" trong hướng dẫn.");
 let res;
 try{res=await fetch(u+"/bep",{cache:"no-store",headers:{authorization:"Bearer "+tok},signal:limit(TIMEOUT).signal})}catch(err){throw netFail()}
 if(res.status===401)throw fail("token",MSG.badToken);
 if(res.status===404)return null;
 if(!res.ok)throw fail("http","Máy chủ báo lỗi (mã "+res.status+"). Thử lại sau ít phút.");
 try{return await res.json()}catch(err){throw netFail()}
}

/* ---------- Bảng mã BEP ---------- */
export const bep={state:"idle",msg:"",fresh:false};   // state: idle, loading, ok, missing, error
export function setBep(b){
 bepBox.data=b&&Array.isArray(b.groups)?b:null;
 try{bepBox.data?localStorage.setItem(BKEY,JSON.stringify(bepBox.data)):localStorage.removeItem(BKEY)}catch(e){}
 bep.fresh=!!bepBox.data;bep.state=bepBox.data?"ok":"missing";emit("bep");
}
export async function loadBep(){
 if(!connected()||!navigator.onLine||bep.state==="loading")return;
 bep.state="loading";emit("bep");
 try{const r=await api("/bep");setBep(await r.json())}
 catch(err){
  if(err.status===401){bep.state="error";bep.msg="Mã riêng không đúng";emit("bep");emit("lock","Mã riêng trên máy này không còn đúng. Nhập lại mã mới.")}
  else if(err.status===404)setBep(null);
  else{bep.state="error";bep.msg=isNetErr(err)?"Máy chủ không trả lời":"Máy chủ báo lỗi ("+(err.status||err.message)+")";emit("bep")}
 }
 finally{if(bep.state==="loading"){bep.state="error";bep.msg="Có lỗi khi tải";emit("bep")}}
}
