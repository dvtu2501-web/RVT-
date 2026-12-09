/* Điểm vào: nối các module, điều hướng giữa 5 màn, phím tắt */
import {$,$$,on} from "./util.js";
import {S,W} from "./state.js";
import {startRouter,navigate} from "./router.js";
import {initShell,setView,paintChrome} from "./ui-shell.js";
import {initSync,registerSW,loadBep,connected,sync} from "./sync.js";
import {initTerms} from "./terms.js";
import {initTutor} from "./tutor.js";
import {initInstall} from "./install.js";
import {initToday,renderToday,reloadToday,goWeek,busyTyping} from "./today.js";
import {initMap,renderMap} from "./map.js";
import {initLookup,showLookup,focusSearch} from "./lookup.js";
import {initRelease,renderRelease} from "./release.js";
import {initSettings,showSettings} from "./settings.js";
import {initGate} from "./gate.js";
import {initReminder,pushMeta,checkReminder} from "./reminder.js";

const SHOW={
 "hom-nay":()=>renderToday(),
 "lo-trinh":()=>renderMap(),
 "tra-cuu":r=>showLookup(r),
 "phat-hanh":()=>renderRelease(),
 "cai-dat":()=>showSettings()};
let view=null;

function enter(r,initial){
 const changed=r.view!==view;view=r.view;
 $$(".view").forEach(s=>{s.hidden=s.id!=="v-"+r.view});
 setView(r.view);
 if(changed&&!initial){window.scrollTo(0,0);$("#tbTitle").focus({preventScroll:true})}
 SHOW[r.view](r);
}
/* Dữ liệu bị thay từ bên ngoài (đồng bộ, nhập file, xóa): vẽ lại màn đang xem, trừ khi ghi chú đang gõ dở chưa lưu */
function reload(){
 paintChrome();
 if(view==="hom-nay"){if(!busyTyping())reloadToday();return}
 if(view&&view!=="tra-cuu"&&view!=="cai-dat")SHOW[view]({view});
 if(view==="cai-dat")showSettings();
}

function keys(){
 document.addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==="k"&&$("#gate").hidden&&!$("dialog[open]")){e.preventDefault();focusSearch();return}
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||view!=="hom-nay")return;
  if(e.target.closest("input,textarea,select,[contenteditable],#panel,dialog"))return;
  if(e.key==="ArrowLeft")goWeek(S.cur-1);else if(e.key==="ArrowRight")goWeek(S.cur+1);
 });
 // Liên kết "Bỏ qua, tới bài học": đưa tiêu điểm vào nội dung chính
 $("#skipBtn").addEventListener("click",()=>{
  const go=()=>{const t=$("#weekTitle")||$("#main");t.setAttribute("tabindex","-1");t.focus();t.scrollIntoView({block:"start"})};
  if(view!=="hom-nay"){navigate("#hom-nay");setTimeout(go,60)}else go();
 });
}

initShell();initInstall();initSync();initReminder();
initToday();initMap();initLookup();initRelease();initSettings();initTutor();initTerms();
on("progress",paintChrome);on("reload",reload);
on("persist",paintChrome);
paintChrome();keys();
initGate();
startRouter(enter);
registerSW().then(()=>{pushMeta();checkReminder()});
if(connected()){sync();loadBep()}
// Phòng khi chỉ số tuần trong dữ liệu đồng bộ lệch phạm vi
if(!(S.cur>=0&&S.cur<W.length))S.cur=0;
