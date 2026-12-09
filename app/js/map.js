/* Màn Lộ trình: bản đồ 7 giai đoạn, 28 ô tuần. Một điểm dừng Tab cho cả bản đồ, mũi tên di chuyển giữa ô. */
import {$,$$,esc,icon,fillBars} from "./util.js";
import {S,W,STAGES,setVal,wDone,weekFull,allDone,TOTAL,pct,stageWeeks} from "./state.js";
import {navigate} from "./router.js";

function cell(w){
 const d=wDone(w),n=w[3].length,full=d===n,now=w[1]===S.cur;
 const state=full?"full":now?"now":d>0?"part":"none";
 // Tên truy cập được bắt đầu bằng đúng chữ nhìn thấy trên ô (T0, tên tuần, trạng thái), rồi mới diễn giải thêm
 const vis=now?"Đang học":full?"Xong":d+"/"+n;
 const label=`T${w[1]} ${w[2]} ${vis}. Tuần ${w[1]}, ${d} trên ${n} việc${full?", đã xong":""}${now?", đang học":""}`;
 return `<button type="button" class="wcell is-${state}${now?" is-now":""}" data-w="${w[1]}" data-t="${esc(w[2])}" data-c="${d}/${n}" tabindex="${now?0:-1}" aria-label="${esc(label)}"${now?' aria-current="step"':""}>
  <span class="wc-n">${full?icon("check","ic-sm"):""}<span>T${w[1]}</span></span>
  <span class="wc-t">${esc(w[2])}</span>
  <span class="wc-c">${now?"Đang học":full?"Xong":d+"/"+n}</span>
  <span class="wc-bar" aria-hidden="true"><i data-pct="${full?100:d/n*100}"></i></span>
 </button>`;
}
export function renderMap(){
 const d=allDone(),w=W[S.cur];
 const stages=STAGES.map((s,k)=>{
  const ws=stageWeeks(k),wf=ws.filter(weekFull).length;
  return `<section class="stg-row" aria-labelledby="stg-${k}">
   <div class="stg-head"><h2 id="stg-${k}">Giai đoạn ${s[0]} · ${esc(s[1])}</h2><p class="stg-count">${wf} / ${ws.length} tuần xong</p><p class="stg-desc">${esc(s[2])}</p></div>
   <div class="wgrid">${ws.map(cell).join("")}</div></section>`}).join("");
 $("#map").innerHTML=`
 <div class="map-head">
  <p class="map-now">${d===0&&S.cur===0?"Bắt đầu từ tuần 0.":`Bạn đang ở tuần ${w[1]}.`} <a class="btn btn-pri btn-sm" href="#hom-nay">Vào bài</a></p>
  <p class="map-total"><b>${d} / ${TOTAL}</b> việc, ${pct()}%</p>
 </div>
 <div class="map-cells" role="group" aria-label="Bản đồ 28 tuần">${stages}</div>
 <p class="map-preview" id="mapPreview" aria-hidden="true">Chọn một tuần để xem tên.</p>`;
 fillBars($("#map"));
}

function move(cur,key){
 const cells=$$(".wcell"),i=cells.indexOf(cur);let t=null;
 if(key==="ArrowRight")t=cells[i+1];else if(key==="ArrowLeft")t=cells[i-1];
 else if(key==="Home")t=cells[0];else if(key==="End")t=cells[cells.length-1];
 else{ // Lên, xuống: ô gần nhất ở hàng kế tiếp theo hình học
  const r=cur.getBoundingClientRect(),cx=r.left+r.width/2,down=key==="ArrowDown";let best=1e9;
  for(const c of cells){const q=c.getBoundingClientRect();
   if(down?q.top<r.bottom-4:q.bottom>r.top+4)continue;
   const dist=Math.abs(down?q.top-r.bottom:r.top-q.bottom)*100+Math.abs(q.left+q.width/2-cx);
   if(dist<best){best=dist;t=c}}
 }
 return t;
}
export function initMap(){
 const root=$("#map");
 root.addEventListener("click",e=>{
  const c=e.target.closest(".wcell");if(!c)return;
  setVal("cur",+c.dataset.w);navigate("#hom-nay");
 });
 root.addEventListener("keydown",e=>{
  const c=e.target.closest(".wcell");if(!c||!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(e.key))return;
  const t=move(c,e.key);e.preventDefault();
  if(t){$$(".wcell").forEach(x=>x.tabIndex=-1);t.tabIndex=0;t.focus()}
 });
 const prev=e=>{const c=e.target.closest(".wcell");if(c)$("#mapPreview").textContent=`Tuần ${c.dataset.w}: ${c.dataset.t} · ${c.dataset.c} việc`};
 root.addEventListener("focusin",prev);root.addEventListener("mouseover",prev);
}
