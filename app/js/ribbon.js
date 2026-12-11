/* Dải lệnh (ribbon), Options Bar, chỗ đặt thanh trạng thái, View Control Bar.
   Chỉ gọi lại hàm đã có (goWeek, setDetail, setTheme...). Trạng thái lưu duy nhất: SET.rbCollapsed, SET.detail, SET.theme. */
import {$,$$,on} from "./util.js";
import {S,SET,saveSet,W,STAGES} from "./state.js";
import {navigate} from "./router.js";
import {goWeek,setDetail,detailMatches,anyFoldOpen} from "./today.js";
import {dueCount} from "./learn.js";
import {setTheme} from "./settings.js";

let view="hom-nay";
const RIBBON_VIEWS=["hom-nay","lo-trinh"];
const mqWide=matchMedia("(min-width:640px)");

/* Nhãn dài (từ 640px) và nhãn ngắn (dưới 640px) của một nút; nhãn dài luôn có cho trình đọc màn hình */
function label(btn,long,short){
 const t=$(".rb-t",btn);t.textContent="";
 const a=document.createElement("span");a.className="rb-lg";a.textContent=long;
 const b=document.createElement("span");b.className="rb-sh";b.setAttribute("aria-hidden","true");b.textContent=short;
 t.append(a,b);
}
const setIcon=(btn,id)=>$("use",btn).setAttribute("href","#i-"+id);

function paintRibbon(){
 const show=RIBBON_VIEWS.includes(view),rb=$("#ribbon"),w=W[S.cur];
 rb.hidden=!show;
 $$("#ribbon .rb-panel[data-for]").forEach(p=>{p.hidden=!p.dataset.for.split(" ").includes(view)});
 // #askTop (id giữ nguyên, kiểm thử dùng): nằm trong dải lệnh khi dải đang hiện và mở, không thì ở thanh đỉnh (dải gập vẫn mở được gia sư)
 const ask=$("#askTop"),host=show&&!SET.rbCollapsed?$("#rbAsk"):$("#tbRight");
 if(ask.parentElement!==host)host.append(ask);
 ask.classList.toggle("rb-btn",host.id==="rbAsk");$("#rbAsk").hidden=!show;
 if(show){
  const pv=W[S.cur-1],nx=W[S.cur+1],pb=$("[data-act=rb-prev]"),nb=$("[data-act=rb-next]");
  label(pb,pv?"Tuần "+pv[1]:"Tuần trước",pv?"T"+pv[1]:"T trước");pb.title=pv?"Tuần trước: "+pv[2]:"Đang ở tuần đầu";pb.setAttribute("aria-disabled",String(!pv));
  label(nb,nx?"Tuần "+nx[1]:"Tuần sau",nx?"T"+nx[1]:"T sau");nb.title=nx?"Tuần sau: "+nx[2]:"Đang ở tuần cuối";nb.setAttribute("aria-disabled",String(!nx));
  const n=dueCount(),rv=$("[data-act=rb-review]");
  label(rv,"Ôn tập",n?"Ôn "+n:"Ôn");
  $("#rbDue").hidden=!n;$("#rbDue").textContent=n;$("#rbDueSr").textContent=n?", "+n+" câu cần ôn hôm nay":", hôm nay không có câu cần ôn";
  rv.title=n?n+" câu cần ôn hôm nay":"Hôm nay không có câu cần ôn";
  const fb=$("[data-act=rb-fold]"),open=anyFoldOpen();
  label(fb,open?"Gập bài":"Mở bài",open?"Gập":"Mở");setIcon(fb,open?"fold":"unfold");fb.title=open?"Gập các khối trong bài":"Mở các khối trong bài";
 }
 // Gập dải lệnh (lưu trong rrl-settings). Dưới 640px dải chỉ là một hàng nên không có nút gập
 const off=SET.rbCollapsed;
 rb.classList.toggle("is-collapsed",off);
 const t=$("#rbToggle"),l=off?"Mở dải lệnh":"Thu gọn dải lệnh";
 t.setAttribute("aria-expanded",String(!off));t.setAttribute("aria-label",l);t.title=l;
 // Options Bar: chỉ ở Hôm nay
 $("#optbar").hidden=view!=="hom-nay";
 const sel=$("#wkSel");
 if(sel.value!==String(S.cur))sel.value=String(S.cur);
 const st=STAGES[w[0]];$("#obStage").textContent="Giai đoạn "+st[0]+" · "+st[1];
}

/* Ô chọn tuần: nhóm theo giai đoạn, dựng một lần */
function buildSelect(){
 const sel=$("#wkSel");
 STAGES.forEach((s,k)=>{
  const g=document.createElement("optgroup");g.label="Giai đoạn "+s[0]+" · "+s[1];
  W.filter(w=>w[0]===k).forEach(w=>{const o=document.createElement("option");o.value=String(w[1]);o.textContent="Tuần "+w[1]+" · "+w[2];g.append(o)});
  sel.append(g);
 });
}

/* Khi người dùng tự gập hay mở từng khối thì không mức nào còn đúng: bỏ chọn cả ba (aria-pressed=false là trạng thái thật, không báo sai mức)
   và nói rõ "đang tùy chỉnh" trong tên nhóm. Mức đã chọn vẫn lưu trong SET.detail; bấm lại một nút là áp dụng lại cho cả bài. */
function paintVcb(){
 const g=$("#vcbDetail");g.hidden=view!=="hom-nay";
 const ok=detailMatches();
 $$("button",g).forEach(b=>b.setAttribute("aria-pressed",String(ok&&b.dataset.d===SET.detail)));
 g.setAttribute("aria-label",ok?"Mức chi tiết của bài":"Mức chi tiết của bài, đang tùy chỉnh");
 g.title=ok?"":"Đang tùy chỉnh: bấm một mức để áp dụng lại cho cả bài";
}

/* Thanh trạng thái: đáy màn hình từ 640px; dưới 640px nằm trong thanh đỉnh (chỗ duy nhất còn thấy tiến độ vì đáy đã có hàng tab) */
function placeStatus(){
 const host=mqWide.matches?$("#app"):$("#tbRight"),st=$("#status");
 if(st.parentElement!==host)host.append(st);
}

/* Chiều cao thật của khung trên (cho ngăn ghim, cuộn tới mục, chiều cao tối thiểu của cột) */
function watchChrome(){
 const c=$("#chrome"),set=()=>document.documentElement.style.setProperty("--chrome-live",c.offsetHeight+"px");
 set();
 if(window.ResizeObserver)new ResizeObserver(set).observe(c);else addEventListener("resize",set);
}

export function initRibbon(){
 buildSelect();placeStatus();watchChrome();
 mqWide.addEventListener("change",()=>{placeStatus();paintRibbon()});

 $("#ribbon").addEventListener("click",e=>{
  const b=e.target instanceof Element&&e.target.closest("[data-act]");if(!b)return;
  const a=b.dataset.act;
  if(a==="rb-prev"||a==="rb-next"){if(b.getAttribute("aria-disabled")!=="true")goWeek(S.cur+(a==="rb-prev"?-1:1))}
  else if(a==="rb-review")navigate("#on-tap");
  else if(a==="rb-fold")setDetail(anyFoldOpen()?"gon":"du");
 });
 $("#rbToggle").addEventListener("click",()=>{SET.rbCollapsed=!SET.rbCollapsed;saveSet();paintRibbon()});
 $("#wkSel").addEventListener("change",e=>goWeek(+e.target.value,{focus:false}));

 // Tab ngữ cảnh "Sửa | Tuần N": đưa về bài của tuần đang học; nếu dải lệnh đang gập thì mở ra (như tab ngữ cảnh của Revit bật dải lệnh của nó)
 $("#ctxTab").addEventListener("click",()=>{
  if(SET.rbCollapsed){SET.rbCollapsed=false;saveSet();paintRibbon()}
  const t=$("#weekTitle");if(!t)return;
  t.scrollIntoView({block:"start"});t.focus({preventScroll:true});
 });

 $("#vcbDetail").addEventListener("click",e=>{const b=e.target.closest("button");if(b)setDetail(b.dataset.d)});
 $("#vcbTheme").addEventListener("click",e=>{const b=e.target.closest("button");if(b)setTheme(b.dataset.t)});

 on("view",v=>{view=v;paintRibbon();paintVcb()});
 for(const ev of ["progress","persist","quiz","reload"])on(ev,paintRibbon);
 on("detail",()=>{paintVcb();if(RIBBON_VIEWS.includes(view))paintRibbon()});
}
