/* Khung app: thanh điều hướng, thanh đỉnh, ngăn phụ (Gia sư, Thuật ngữ).
   Ngăn phụ có 3 dạng theo bề rộng: ghim cột phải (>=1100), ngăn đè bên phải (640-1099), tờ kéo từ đáy (<640). */
import {$,$$,emit} from "./util.js";
import {S,W,pct,released,streak,flags} from "./state.js";
import {dueCount} from "./learn.js";
import {VIEWS} from "./router.js";

const mqPinned=matchMedia("(min-width:1100px)"),mqOverlay=matchMedia("(min-width:640px)");
export const pinned=()=>mqPinned.matches;
const sheet=()=>!mqOverlay.matches;
let isOpen=false,from=null,hist=false,goHash=null;

/* ---------- Thanh đỉnh và nav ---------- */
export function setView(view){
 // Màn Ôn tập mở từ Hôm nay nên giữ Hôm nay sáng trên thanh điều hướng
 const nv=view==="on-tap"?"hom-nay":view;
 $$(".nav-link").forEach(a=>{a.dataset.v===nv?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current")});
 const t=$("#tbTitle");t.textContent=VIEWS[view];
 // Màn Hôm nay có h1 riêng là tên tuần; các màn khác lấy tên màn làm h1
 if(view==="hom-nay")t.removeAttribute("role");else t.setAttribute("role","heading");
 if(view!=="hom-nay")t.setAttribute("aria-level","1");else t.removeAttribute("aria-level");
 $("#ctxTab").hidden=view!=="hom-nay";
 emit("view",view);
 document.title=view==="hom-nay"?"Revit Residence Lab · Tự học Revit 2027 trong 28 tuần":VIEWS[view]+" · Revit Residence Lab";
}
export function paintChrome(){
 const p=pct()+"%";$("#progChip").textContent=p;$("#progChip").setAttribute("aria-label","Tiến độ tổng "+p);
 const rv=released()?"C01":"P01";$("#stamp").textContent=rv;$("#stamp").classList.toggle("is-c",rv==="C01");
 // Thanh trạng thái: lưu, chuỗi ngày học, số câu cần ôn (id #net, #progChip, #stamp giữ nguyên, chỗ đặt do ribbon.js lo)
 const sv=$("#sbSaved");sv.textContent=flags.saveFailed?"Chưa lưu được":"Đã lưu";sv.dataset.s=flags.saveFailed?"warn":"ok";
 sv.title=flags.saveFailed?"Không lưu được vào máy này. Hãy xuất file sao lưu ở Cài đặt.":"Tiến độ đã lưu trên máy này";
 const k=streak(),d=dueCount();$("#sbStreak").textContent=k>0?"Chuỗi "+k+" ngày":"Chưa có chuỗi ngày học";
 $("#sbDue").textContent=d>0?d+" câu cần ôn":"Không có câu cần ôn";
 // QAT và tab ngữ cảnh theo tuần đang học
 const w=W[S.cur];
 if(w){$("#qatLong").textContent="Revit Residence Lab · NP01 · Tuần "+w[1];$("#qatShort").textContent="Tuần "+w[1]+" · "+w[2];$("#ctxTab").textContent="Sửa | Tuần "+w[1]}
}

/* ---------- Ngăn phụ ---------- */
const panel=()=>$("#panel");
const modal=()=>sheet()&&panel().dataset.tab==="tutor";
export function reflect(){
 const p=panel(),pin=pinned(),m=!pin&&isOpen&&modal();
 p.classList.toggle("open",isOpen&&!pin);
 p.inert=!pin&&!isOpen;
 if(pin){p.setAttribute("role","complementary");p.removeAttribute("aria-modal")}
 else{p.setAttribute("role","dialog");p.setAttribute("aria-modal",m?"true":"false")}
 // Tờ gia sư đầy màn trên điện thoại: phần còn lại của trang bị khóa
 $("#chrome").inert=m;$("#col").inert=m;$("#skipBtn").inert=m;
 $("#fab").hidden=isOpen&&!pin;
 $("#panelX").hidden=pin;
}
export function setTab(t){
 panel().dataset.tab=t;
 for(const k of ["tutor","gloss"]){
  const sel=k===t,tab=$("#ptab-"+k);
  tab.setAttribute("aria-selected",sel);tab.tabIndex=sel?0:-1;$("#pp-"+k).hidden=!sel;
 }
 reflect();
}
export function openPanel(tab,{from:el,focus=true}={}){
 from=el||document.activeElement;
 setTab(tab);
 if(!pinned()){
  isOpen=true;
  if(sheet()&&tab==="tutor"&&!hist){history.pushState({rrlPanel:1},"");hist=true}
 }
 reflect();updateVV();
 if(focus)requestAnimationFrame(()=>{
  const t=tab==="tutor"?$("#ask"):($("#glossBody").hidden?$("#ptab-gloss"):$("#popTitle"));
  t.focus({preventScroll:true});
 });
}
function doClose(restore){
 isOpen=false;reflect();
 if(restore&&from&&document.contains(from))from.focus({preventScroll:true});
 from=null;
}
export function closePanel({restore=true}={}){
 if(pinned()){
  if(panel().dataset.tab==="gloss")setTab("tutor");
  if(restore&&from&&document.contains(from))from.focus({preventScroll:true});
  from=null;return;
 }
 if(!isOpen)return;
 if(hist){history.back();return}   // popstate gọi doClose
 doClose(restore);
}

/* Chiều cao tờ gia sư theo bàn phím ảo (iOS không co khung nhìn bố cục) */
function updateVV(){if(window.visualViewport)document.documentElement.style.setProperty("--vvh",visualViewport.height+"px")}

export function initShell(){
 $("#panelX").addEventListener("click",()=>closePanel());
 // Bấm liên kết nội bộ trong tờ trên điện thoại: đóng tờ, giữ nguyên lịch sử (Back quay về trang trước khi mở tờ)
 panel().addEventListener("click",e=>{
  const a=e.target instanceof Element&&e.target.closest("a[href^='#']");
  if(!a||e.defaultPrevented||!isOpen||!sheet())return;
  // Đã thêm một mục lịch sử khi mở tờ: lùi lại để gỡ nó, rồi mới chuyển trang, để Back không bị thừa một bước
  if(hist){e.preventDefault();goHash=a.getAttribute("href");history.back();return}
  doClose(false);
 });
 $("#fab").addEventListener("click",e=>openPanel("tutor",{from:e.currentTarget}));
 $("#askTop").addEventListener("click",e=>openPanel("tutor",{from:e.currentTarget}));
 $$("#panel [role=tab]").forEach(b=>{
  b.addEventListener("click",()=>setTab(b.id.slice(5)));
  b.addEventListener("keydown",e=>{
   if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;
   const o=b.id==="ptab-tutor"?"gloss":"tutor";e.preventDefault();setTab(o);$("#ptab-"+o).focus();
  });
 });
 // Nút Back của hệ thống đóng tờ gia sư
 window.addEventListener("popstate",()=>{if(!hist)return;hist=false;if(goHash){const h=goHash;goHash=null;doClose(false);location.hash=h}else doClose(true)});
 document.addEventListener("keydown",e=>{
  if(e.key!=="Escape"||$("dialog[open]"))return;
  if(pinned()){if(panel().contains(document.activeElement)&&panel().dataset.tab==="gloss"){e.preventDefault();closePanel()}return}
  if(isOpen){e.preventDefault();closePanel()}
 });
 // Tờ thuật ngữ thấp: bấm ra ngoài thì đóng. Ngăn đè và tờ gia sư không đóng khi bấm ngoài (tránh mất câu đang gõ).
 document.addEventListener("pointerdown",e=>{
  if(isOpen&&sheet()&&panel().dataset.tab==="gloss"&&!(e.target instanceof Element&&e.target.closest("#panel,.term")))closePanel({restore:false});
 });
 for(const mq of [mqPinned,mqOverlay])mq.addEventListener("change",()=>{if(pinned()){isOpen=false;if(hist){hist=false;history.back()}}reflect()});
 if(window.visualViewport){visualViewport.addEventListener("resize",updateVV)}
 updateVV();setTab("tutor");
}
