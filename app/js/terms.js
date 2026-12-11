/* Thuật ngữ gạch chấm trong bài và nội dung tab Thuật ngữ của ngăn phụ.
   Mỗi thuật ngữ chỉ gạch ở lần xuất hiện đầu tiên trong một tuần. Khớp đúng chữ hoa, chữ thường như trong từ điển. */
import {$,esc} from "./util.js";
import {GL} from "./state.js";
import {openPanel,closePanel} from "./ui-shell.js";
import {focusGloss} from "./lookup.js";
import {askAbout} from "./tutor.js";

const TKEYS=[];GL.items.forEach((g,i)=>[g[0],...(g[4]||[])].forEach(k=>TKEYS.push([k,i])));
TKEYS.sort((a,b)=>b[0].length-a[0].length);
const TMAP=new Map(TKEYS);
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\\/]/g,"\\$&");
const TRE=TKEYS.length?new RegExp("(?<![\\p{L}\\p{N}_])("+TKEYS.map(k=>reEsc(k[0])).join("|")+")(?![\\p{L}\\p{N}_])","gu"):null;

/* Trả về hàm gắn thuật ngữ cho một lần vẽ (mỗi lần vẽ có tập "đã gạch" riêng) */
export function makeLinker(){
 const seen=new Set();
 return s=>!TRE?esc(s):esc(s).replace(TRE,m=>{
  const i=TMAP.get(m);if(i===undefined||seen.has(i))return m;seen.add(i);
  return `<button type="button" class="term" data-g="${i}" aria-haspopup="dialog" title="Xem nghĩa: ${esc(GL.items[i][1])}">${m}</button>`;
 });
}

let cur=-1;
export function showTerm(i,from){
 const g=GL.items[i];if(!g)return;cur=i;
 $("#popTitle").textContent=g[0];$("#popVn").textContent=g[1];$("#popTxt").textContent=g[2];
 $("#popGrp").textContent=g[3]||"";
 const alt=(g[4]||[]).join(", ");$("#popAlt").textContent=alt;$("#popAltRow").hidden=!alt;
 $("#glossEmpty").hidden=true;$("#glossBody").hidden=false;
 openPanel("gloss",{from});
}
export function initTerms(){
 document.addEventListener("click",e=>{
  const t=e.target.closest(".term");if(t){e.preventDefault();showTerm(+t.dataset.g,t)}
 });
 $("#popClose").addEventListener("click",()=>closePanel());
 $("#popMore").addEventListener("click",e=>{e.preventDefault();const i=cur;closePanel({restore:false});focusGloss(i)});
 $("#popAsk").addEventListener("click",()=>{const g=GL.items[cur];if(g)askAbout(`Giải thích giúp tôi thuật ngữ "${g[0]}" (${g[1]}) trong Revit, và nó dùng ở đâu trong bài tập NP01?`)});
}
