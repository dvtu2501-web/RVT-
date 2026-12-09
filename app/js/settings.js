/* Màn Cài đặt: giao diện, nhắc học, đồng bộ và sao lưu, kết nối máy chủ (nâng cao), vùng nguy hiểm */
import {$,$$,on,emit,toast,download,today,confirmBox,icon} from "./util.js";
import {S,SET,saveSet,merge,isState,persist,resetState,flags} from "./state.js";
import {apiBase,connected,verify,setBep,sync,syncInfo,lastSyncText,paintNet,okUrl} from "./sync.js";
import {canInstall,promptInstall} from "./install.js";
import {remStatus,enableReminder,disableReminder,setRemTime,downloadIcs} from "./reminder.js";
import {lockApp} from "./gate.js";

/* ---------- Giao diện sáng, tối ---------- */
export function applyTheme(){
 const t=SET.theme||"auto";
 if(t==="auto")delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=t;
 $$("#themeSeg button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.t===t)));
}
const exportJson=()=>download(new Blob([JSON.stringify({app:"revit-residence-lab",exported:new Date().toISOString(),state:S},null,1)],{type:"application/json"}),"revit-residence-lab-"+today()+".json");

function paintRem(){
 $("#remTime").value=SET.remTime;
 const sw=$("#remSw");sw.setAttribute("aria-checked",String(!!SET.remOn));
 $("#remMsg").textContent=remStatus();
}
function paintConn(){
 $("#apiBase").value=apiBase();$("#token").value=SET.token;$("#model").value=SET.model;
 $("#connBox").open=!connected();
}
/* Gọi khi mở màn Cài đặt hoặc khi dữ liệu thay đổi từ nơi khác */
export function showSettings(){
 applyTheme();paintRem();paintConn();
 $("#syncMsg").textContent=syncInfo.msg||lastSyncText();
 $("#instRow").hidden=!canInstall();
}

export function initSettings(){
 applyTheme();
 $("#themeSeg").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;SET.theme=b.dataset.t;saveSet();applyTheme()});
 $("#instBtn").addEventListener("click",()=>promptInstall());
 on("install",()=>{$("#instRow").hidden=!canInstall()});
 on("syncmsg",()=>{$("#syncMsg").textContent=syncInfo.msg});
 on("conn",paintConn);

 // Nhắc học
 $("#remSw").addEventListener("click",async()=>{
  if(SET.remOn)await disableReminder();else await enableReminder($("#remTime").value);
  paintRem();
 });
 $("#remTime").addEventListener("change",()=>{setRemTime($("#remTime").value);paintRem()});
 $("#remIcs").addEventListener("click",()=>downloadIcs($("#remTime").value));

 // Đồng bộ và sao lưu
 $("#syncNow").addEventListener("click",()=>sync(true));
 $("#exp").addEventListener("click",exportJson);
 $("#impBtn").addEventListener("click",()=>$("#impFile").click());
 $("#impFile").addEventListener("change",async e=>{
  const f=e.target.files[0];if(!f)return;
  try{const j=JSON.parse(await f.text()),st=j&&j.state||j;if(!isState(st))throw new Error("format");if(merge(st)){persist();emit("reload");toast("Đã nạp và gộp tiến độ")}else toast("File không có gì mới hơn dữ liệu trên máy")}
  catch(err){toast("File không đúng định dạng")}
  e.target.value="";
 });

 // Kết nối máy chủ
 $("#model").addEventListener("change",()=>{SET.model=$("#model").value;saveSet()});
 $("#saveConn").addEventListener("click",async()=>{
  const u=$("#apiBase").value.trim().replace(/\/+$/,""),tok=$("#token").value.trim(),m=$("#connMsg"),btn=$("#saveConn");
  m.className="hint";
  if(!okUrl(u)){m.classList.add("is-err");m.textContent="Địa chỉ phải bắt đầu bằng https://";$("#apiBase").focus();return}
  SET.model=$("#model").value;saveSet();
  btn.disabled=true;btn.textContent="Đang thử…";btn.setAttribute("aria-busy","true");m.textContent="";
  try{
   const b=await verify(u,tok);SET.apiBase=u;SET.token=tok;saveSet();setBep(b);
   m.classList.add("is-ok");
   m.innerHTML=icon("check","ic-sm")+" Kết nối thành công. "+(b?"Gia sư, đồng bộ và bảng mã BEP đã sẵn sàng.":"Máy chủ chưa có bảng mã BEP (khóa \"bep\" trong KV).");
   paintNet();sync(true);
  }catch(err){m.classList.add("is-err");m.textContent=err.message}
  btn.disabled=false;btn.textContent="Lưu và thử kết nối";btn.removeAttribute("aria-busy");
 });
 $("#forget").addEventListener("click",async()=>{
  const ok=await confirmBox({title:"Ngắt kết nối máy này?",body:"Mã riêng sẽ bị xóa khỏi máy này. Tiến độ vẫn giữ trên máy; bảng mã BEP bị xóa cho tới khi nhập lại mã.",focus:1,
   actions:[{label:"Ngắt kết nối",value:true,kind:"danger"},{label:"Giữ nguyên",value:false}]});
  if(ok)lockApp("Đã ngắt kết nối máy này. Nhập lại mã để mở app.",true);
 });

 // Vùng nguy hiểm
 $("#wipe").addEventListener("click",async()=>{
  const ok=await confirmBox({title:"Xóa bản tiến độ trên máy này?",
   body:"Chỉ xóa bản đang lưu trên máy này: tiến độ, ghi chú và checklist. "+(connected()?"Máy chủ vẫn giữ bản của bạn, và vì đang bật đồng bộ nên ở lần đồng bộ kế tiếp dữ liệu sẽ được tải lại từ máy chủ. ":"")+"Không hoàn tác được trừ khi bạn đã lưu ra file. Nên lưu ra file trước.",focus:2,
   actions:[{label:"Lưu ra file trước",kind:"pri",keep:true,run:exportJson},{label:"Xóa bản trên máy này",value:true,kind:"danger"},{label:"Giữ nguyên",value:false}]});
  if(ok){resetState();flags.saveFailed=false;emit("reload");
   toast(connected()?"Đã xóa bản trên máy này. Lần đồng bộ kế tiếp sẽ tải lại dữ liệu từ máy chủ.":"Đã xóa bản tiến độ trên máy này")}
 });
}
