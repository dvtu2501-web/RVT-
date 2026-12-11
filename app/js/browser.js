/* Trình duyệt dự án (Project Browser): cây giai đoạn → tuần, cột trái từ 1100px (dưới đó CSS ẩn đi).
   Dựng một lần từ STAGES và W (cùng nguồn với màn Lộ trình), sau đó chỉ cập nhật số việc và tuần đang học tại chỗ. */
import {$,$$,on,esc} from "./util.js";
import {S,W,STAGES,wDone} from "./state.js";
import {navigate} from "./router.js";
import {goWeek} from "./today.js";

let view="hom-nay",lastStage=-1;

function build(){
 $("#brTree").innerHTML=STAGES.map((s,k)=>{
  const ws=W.filter(w=>w[0]===k);
  return `<details class="br-stage" data-s="${k}"><summary><span class="br-sn">GĐ ${s[0]}</span><span class="br-st">${esc(s[1])}</span></summary>
   <ul class="br-weeks">${ws.map(w=>`<li><a class="br-wk" href="#hom-nay/${w[1]}" data-w="${w[1]}"><span class="br-n">T${w[1]}</span><span class="br-t">${esc(w[2])}</span><span class="br-c"></span></a></li>`).join("")}</ul></details>`;
 }).join("");
}

function paint(){
 const cur=W[S.cur];
 $$("#brTree .br-wk").forEach(a=>{
  const w=W[+a.dataset.w],d=wDone(w),n=w[3].length,now=w[1]===cur[1];
  $(".br-c",a).textContent=d+"/"+n;
  a.setAttribute("aria-label",`T${w[1]} ${w[2]} ${d}/${n}. Tuần ${w[1]}, ${d} trên ${n} việc${d===n?", đã xong":""}${now?", đang học":""}`);
  a.classList.toggle("is-done",d===n);
  if(now)a.setAttribute("aria-current","true");else a.removeAttribute("aria-current");
 });
 // Giai đoạn của tuần đang học tự mở khi đổi giai đoạn; giai đoạn người dùng tự mở thì giữ nguyên
 if(cur[0]!==lastStage){lastStage=cur[0];const d=$(`#brTree details[data-s="${cur[0]}"]`);if(d)d.open=true}
}

export function initBrowser(){
 build();paint();
 // Bấm tuần: dùng đúng hàm đổi tuần của màn Hôm nay; đang ở màn khác thì về Hôm nay đúng tuần đó. Tiêu điểm ở lại trong cây.
 $("#brTree").addEventListener("click",e=>{
  const a=e.target instanceof Element&&e.target.closest(".br-wk");if(!a)return;
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return; // mở tab mới: để trình duyệt tự làm
  e.preventDefault();
  const n=+a.dataset.w;
  if(view==="hom-nay")goWeek(n,{focus:false});else navigate("#hom-nay/"+n);
 });
 on("view",v=>{view=v});
 for(const ev of ["progress","reload"])on(ev,paint);
}
