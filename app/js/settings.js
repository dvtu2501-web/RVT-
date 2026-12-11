/* Màn Cài đặt: giao diện, nhắc học, sao lưu bằng file, Gia sư AI (khóa API), bảng mã BEP, vùng nguy hiểm */
import {$,$$,on,emit,toast,download,today,confirmBox} from "./util.js";
import {S,SET,saveSet,merge,isState,persist,resetState,flags} from "./state.js";
import {canInstall,promptInstall} from "./install.js";
import {remStatus,enableReminder,disableReminder,setRemTime,downloadIcs} from "./reminder.js";
import {hasBep,bepCount} from "./bep.js";
import {readUse,resetUse,limitUsd,fmtUsd} from "./usage.js";

/* ---------- Giao diện sáng, tối ---------- */
/* Màu thanh trình duyệt (theme-color): tự động thì theo media của hai thẻ meta; chọn tay thì cả hai thẻ cùng lấy màu của giao diện đã chọn */
function paintThemeColor(t){
 const L=$('meta[name=theme-color][media*="light"]'),D=$('meta[name=theme-color][media*="dark"]');
 if(!L||!D)return;
 L.content=t==="dark"?D.dataset.c:L.dataset.c;D.content=t==="light"?L.dataset.c:D.dataset.c;
}
export function applyTheme(){
 const t=SET.theme||"auto";
 if(t==="auto")delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=t;
 $$("#themeSeg button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.t===t)));
 const dark=t==="auto"?matchMedia("(prefers-color-scheme:dark)").matches:t==="dark",q=$(".qat-theme");
 paintThemeColor(t);
 $$("#vcbTheme button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.t===(dark?"dark":"light"))));
 if(q){const l=dark?"Chuyển sang giao diện sáng":"Chuyển sang giao diện tối";q.setAttribute("aria-label",l);q.title=l}
}
/* Nút Sáng/Tối trên QAT: đảo giao diện đang hiển thị (kể cả khi đang ở chế độ Tự động) */
export function toggleTheme(){
 const d=document.documentElement.dataset.theme,dark=d?d==="dark":matchMedia("(prefers-color-scheme:dark)").matches;
 SET.theme=dark?"light":"dark";saveSet();applyTheme();
}
export function setTheme(t){SET.theme=t;saveSet();applyTheme()}
export const exportJson=()=>download(new Blob([JSON.stringify({app:"revit-residence-lab",exported:new Date().toISOString(),state:S},null,1)],{type:"application/json"}),"revit-residence-lab-"+today()+".json");

function paintRem(){
 $("#remTime").value=SET.remTime;
 const sw=$("#remSw");sw.setAttribute("aria-checked",String(!!SET.remOn));
 $("#remMsg").textContent=remStatus();
}
const MODELS=["claude-sonnet-5-5","claude-opus-5-5","claude-haiku-5-5"];
/* File tiến độ thường vài chục KB; tối đa khoảng 2 MB khi cả 28 ghi chú dài hết cỡ 20.000 ký tự, cộng tối đa khoảng 1,5 MB cho 300 câu ôn tập hết cỡ.
   Quá 5 MB: không đọc, tránh treo trang. */
const MAX_IMPORT=5*1024*1024;
function paintAi(){
 // Mỗi lần vẽ lại (mở Cài đặt, nạp file): khóa luôn trở về dạng ẩn
 const k=$("#apiKey"),sb=$("#keyShow");k.type="password";sb.textContent="Hiện khóa";sb.setAttribute("aria-pressed","false");
 k.value=SET.apiKey||"";
 $("#model").value=MODELS.includes(SET.model)?SET.model:MODELS[0];
 $("#keyClear").disabled=!SET.apiKey;
}
function paintUse(){
 const u=readUse(),l=limitUsd(),n=x=>x.toLocaleString("vi-VN");
 $("#useStat").textContent=`Tháng ${u.m.slice(5)}/${u.m.slice(0,4)}: ${n(u.n)} lượt hỏi, ${n(u.in)} token gửi đi, ${n(u.out)} token nhận về. Chi phí ước tính: ${fmtUsd(u.usd)}`+(l?` trên hạn mức ${fmtUsd(l)}`+(u.usd>=l?". Đã chạm hạn mức, gia sư tạm dừng.":"."):". Chưa đặt hạn mức.");
 $("#limitUsd").value=l||"";
}
function paintBepSet(){
 const has=hasBep();
 $("#bepStat").textContent=has?"Đã nạp bảng mã BEP trên máy này ("+bepCount()+" mã).":"Chưa có bảng mã BEP trên máy này.";
 $("#bepClear").hidden=!has;
}
/* Gọi khi mở màn Cài đặt hoặc khi dữ liệu thay đổi từ nơi khác */
export function showSettings(){
 applyTheme();paintRem();paintAi();paintUse();paintBepSet();
 $("#instRow").hidden=!canInstall();
}

export function initSettings(){
 applyTheme();
 matchMedia("(prefers-color-scheme:dark)").addEventListener("change",applyTheme);   // chế độ Tự động: đổi theo hệ thống
 $("#themeSeg").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;SET.theme=b.dataset.t;saveSet();applyTheme()});
 $("#instBtn").addEventListener("click",()=>promptInstall());
 on("install",()=>{$("#instRow").hidden=!canInstall()});
 on("bep",paintBepSet);

 // Nhắc học
 $("#remSw").addEventListener("click",async()=>{
  if(SET.remOn)await disableReminder();else await enableReminder($("#remTime").value);
  paintRem();
 });
 $("#remTime").addEventListener("change",()=>{setRemTime($("#remTime").value);paintRem()});
 $("#remIcs").addEventListener("click",()=>downloadIcs($("#remTime").value));

 // Sao lưu bằng file
 $("#exp").addEventListener("click",exportJson);
 $("#impBtn").addEventListener("click",()=>$("#impFile").click());
 $("#impFile").addEventListener("change",async e=>{
  const f=e.target.files[0];if(!f)return;
  if(f.size>MAX_IMPORT){e.target.value="";toast("File quá lớn, không phải file tiến độ của app");return}
  try{const j=JSON.parse(await f.text()),st=j&&j.state||j;if(!isState(st))throw new Error("format");if(merge(st)){persist();emit("reload");toast("Đã nạp và gộp tiến độ")}else toast("File không có gì mới hơn dữ liệu trên máy")}
  catch(err){toast("File không đúng định dạng")}
  e.target.value="";
 });

 // Gia sư AI: khóa API của chính người dùng, chỉ lưu trên máy này
 $("#model").addEventListener("change",()=>{SET.model=$("#model").value;saveSet()});
 $("#keyShow").addEventListener("click",e=>{
  const k=$("#apiKey"),show=k.type==="password";k.type=show?"text":"password";
  e.currentTarget.textContent=show?"Ẩn khóa":"Hiện khóa";e.currentTarget.setAttribute("aria-pressed",String(show));
 });
 $("#keySave").addEventListener("click",()=>{
  const k=$("#apiKey").value.trim(),m=$("#keyMsg");m.className="hint conn-msg";
  if(!k){m.classList.add("is-err");m.textContent="Chưa dán khóa. Dán khóa bắt đầu bằng sk-ant-… vào ô trên.";$("#apiKey").focus();return}
  if(!/^[!-~]+$/.test(k)){m.classList.add("is-err");m.textContent="Khóa có ký tự lạ hoặc khoảng trắng ở giữa. Dán lại cả chuỗi khóa.";$("#apiKey").focus();return}
  SET.apiKey=k;saveSet();paintAi();m.classList.add("is-ok");m.textContent="Đã lưu khóa trên máy này. Mở Hỏi gia sư để thử.";
 });
 $("#keyClear").addEventListener("click",async()=>{
  const ok=await confirmBox({title:"Xóa khóa API khỏi máy này?",body:"Khóa bị xóa khỏi bộ nhớ của trình duyệt trên máy này. Gia sư sẽ không dùng được cho tới khi bạn dán khóa lại. Khóa trong tài khoản Anthropic không bị ảnh hưởng.",focus:1,
   actions:[{label:"Xóa khóa",value:true,kind:"danger"},{label:"Giữ nguyên",value:false}]});
  if(ok){SET.apiKey="";saveSet();paintAi();const m=$("#keyMsg");m.className="hint conn-msg";m.textContent="Đã xóa khóa khỏi máy này."}
 });

 // Bộ đếm và hạn mức chi tiêu của gia sư
 $("#limitUsd").addEventListener("change",()=>{const v=+$("#limitUsd").value;SET.limitUsd=v>0&&isFinite(v)?Math.round(v*100)/100:"";saveSet();paintUse()});
 $("#useReset").addEventListener("click",()=>{resetUse();paintUse();toast("Đã đặt lại bộ đếm tháng này")});

 // Vùng nguy hiểm
 $("#wipe").addEventListener("click",async()=>{
  const ok=await confirmBox({title:"Xóa bản tiến độ trên máy này?",
   body:"Xóa tiến độ, ghi chú, checklist và câu ôn tập đang lưu trên máy này. Không hoàn tác được trừ khi bạn đã lưu ra file. Nên lưu ra file trước.",focus:2,
   actions:[{label:"Lưu ra file trước",kind:"pri",keep:true,run:exportJson},{label:"Xóa bản trên máy này",value:true,kind:"danger"},{label:"Giữ nguyên",value:false}]});
  if(ok){resetState();flags.saveFailed=false;emit("reload");toast("Đã xóa bản tiến độ trên máy này")}
 });
}
