/* Màn Tra cứu: một ô tìm, 4 tab (Bài học, Thuật ngữ, Mã BEP, Pháp lý), mỗi tab giữ ô tìm và vị trí cuộn riêng.
   Bài học là tab mặc định: tìm khắp 28 tuần, thuật ngữ và pháp lý (Ctrl+K nhảy vào đây). */
import {$,$$,esc,norm,on,icon} from "./util.js";
import {GL} from "./state.js";
import {LOOKUP_TABS,navigate} from "./router.js";
import {askAbout} from "./tutor.js";
import {paintBep,initBep} from "./bep.js";
import {paintLaw,showSource} from "./law.js";
import {searchHtml} from "./search.js";

const PLACE={"bai-hoc":"Tìm bài học, thuật ngữ, pháp lý","tu-dien":"Tìm thuật ngữ, ví dụ: family, khung tên, LOD","ma-bep":"Gõ mã hoặc vật liệu, ví dụ: WA, gạch, chống thấm","phap-ly":"Tìm điều luật, nguồn, ví dụ: giấy phép, N4"};
let tab="bai-hoc",gFilter="";
const qs={"bai-hoc":"","tu-dien":"","ma-bep":"","phap-ly":""},scrolls={};
let pendingGloss=-1;

/* ---------- Thuật ngữ ---------- */
function paintGloss(){
 const q=norm(qs["tu-dien"].trim());
 const hits=GL.items.map((g,i)=>[g,i]).filter(([g])=>(!gFilter||g[3]===gFilter)&&(!q||norm(g[0]+" "+g[1]+" "+g[2]+" "+(g[4]||[]).join(" ")).includes(q)));
 const groups=[["","Tất cả"],...GL.groups.map(x=>[x,x])].map(([v,l])=>[v,l,v?GL.items.filter(g=>g[3]===v).length:GL.items.length]);
 $("#gchips").innerHTML=groups.map(([v,l,n])=>`<button type="button" class="chip" data-gf="${esc(v)}" aria-pressed="${gFilter===v}">${esc(l)} · ${n}</button>`).join("");
 $("#gsel").innerHTML=groups.map(([v,l,n])=>`<option value="${esc(v)}"${gFilter===v?" selected":""}>${esc(l)} (${n})</option>`).join("");
 $("#gcount").textContent=hits.length+" / "+GL.items.length+" thuật ngữ";
 $("#gloss").innerHTML=GL.groups.map(gr=>{const it=hits.filter(([g])=>g[3]===gr);if(!it.length)return"";
  return `<section class="gsec"><h2>${esc(gr)}</h2><div class="gl">${it.map(([g,i])=>`<article class="gi" id="g-${i}"><h3>${esc(g[0])}</h3><p class="vn">${esc(g[1])}</p><p>${esc(g[2])}</p>${(g[4]||[]).length?`<p class="alt">Còn viết: ${g[4].map(esc).join(", ")}</p>`:""}<button type="button" class="btn btn-sm btn-ghost" data-ask="${i}">${icon("chat","ic-sm")} Hỏi gia sư về mục này</button></article>`).join("")}</div></section>`}).join("")
  ||`<p class="empty">Chưa có thuật ngữ “${esc(qs["tu-dien"].trim())}”. Thử bỏ dấu, hoặc hỏi gia sư.</p>`;
}
function applyPending(){
 if(pendingGloss<0)return;const i=pendingGloss;pendingGloss=-1;
 gFilter="";qs["tu-dien"]="";if(tab==="tu-dien")$("#lkQ").value="";
 paintGloss();const el=$("#g-"+i);
 if(el){el.classList.add("flash");el.scrollIntoView({block:"center",behavior:"smooth"});setTimeout(()=>el.classList.remove("flash"),2500)}
}
/* Mở từ điển tại một mục (từ nút "Xem trong từ điển" của ngăn phụ) */
export function focusGloss(i){
 pendingGloss=i;
 if(location.hash==="#tra-cuu/tu-dien"&&tab==="tu-dien")applyPending();else navigate("#tra-cuu/tu-dien");
}

/* ---------- Tab và ô tìm ---------- */
function paintTab(){
 if(tab==="bai-hoc")$("#sres").innerHTML=searchHtml(qs[tab]);
 else if(tab==="tu-dien")paintGloss();
 else if(tab==="ma-bep")paintBep(qs[tab]);
 else paintLaw(qs[tab]);
}
function setTab(t,restore=true){
 if(t!==tab)scrolls[tab]=window.scrollY;
 tab=t;
 $$("#v-tra-cuu [role=tab]").forEach(b=>{const on=b.dataset.t===t;b.setAttribute("aria-selected",on);b.tabIndex=on?0:-1});
 for(const k of LOOKUP_TABS)$("#lp-"+k).hidden=k!==t;
 const q=$("#lkQ");q.value=qs[t];q.placeholder=PLACE[t];
 paintTab();
 if(restore)window.scrollTo(0,scrolls[t]||0);
}
export function showLookup(r){
 const t=r.sub||tab;
 if(r.src){qs["phap-ly"]="";}
 setTab(t,!r.src);
 applyPending();
 if(wantSearch){wantSearch=false;focusQ()}
 if(r.src)requestAnimationFrame(()=>showSource(r.src));
}
let wantSearch=false;
const focusQ=()=>{const q=$("#lkQ");q.focus();q.select()};
export function focusSearch(){
 if(location.hash.split("/")[0]==="#tra-cuu")return focusQ();
 wantSearch=true;navigate("#tra-cuu/"+tab);
}

export function initLookup(){
 $("#cntGloss").textContent=GL.items.length;
 const search=$("#lkQ");
 search.addEventListener("input",()=>{qs[tab]=search.value;paintTab()});
 $$("#v-tra-cuu [role=tab]").forEach(b=>{
  b.addEventListener("click",()=>navigate("#tra-cuu/"+b.dataset.t));
  b.addEventListener("keydown",e=>{
   if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;
   const N=LOOKUP_TABS.length,i=LOOKUP_TABS.indexOf(b.dataset.t),n=LOOKUP_TABS[(i+(e.key==="ArrowRight"?1:N-1))%N];
   e.preventDefault();navigate("#tra-cuu/"+n);$("#lt-"+n).focus();
  });
 });
 $("#gchips").addEventListener("click",e=>{const c=e.target.closest("[data-gf]");if(c){gFilter=c.dataset.gf;paintGloss()}});
 $("#gsel").addEventListener("change",e=>{gFilter=e.target.value;paintGloss()});
 $("#gloss").addEventListener("click",e=>{
  const b=e.target.closest("[data-ask]");if(!b)return;
  const g=GL.items[+b.dataset.ask];
  askAbout(`Giải thích giúp tôi thuật ngữ "${g[0]}" (${g[1]}) trong Revit, và nó dùng ở đâu trong bài tập NP01?`,b);
 });
 // Kết quả tìm bài học: ví dụ điền sẵn ô tìm; thuật ngữ mở đúng mục; pháp lý mang theo từ đang tìm sang tab Pháp lý
 $("#sres").addEventListener("click",e=>{
  const ex=e.target.closest("[data-ex]");
  if(ex){search.value=qs[tab]=ex.dataset.ex;paintTab();search.focus();return}
  const a=e.target.closest("a.s-hit");if(!a)return;
  if(a.dataset.g!==undefined){e.preventDefault();focusGloss(+a.dataset.g)}
  else if(a.dataset.lq)qs["phap-ly"]=qs["bai-hoc"];
 });
 initBep(()=>qs["ma-bep"]);
 on("reload",()=>{if(!$("#v-tra-cuu").hidden&&tab!=="tu-dien")paintTab()});
}
