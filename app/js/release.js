/* Màn Phát hành: checklist 14 mục, tem P01 (nháp) / C01 (phát hành) */
import {$,esc,toast,icon,confirmBox} from "./util.js";
import {S,REL,setVal,relN,released} from "./state.js";

const lead=()=>released()?"Hồ sơ NP01 đã ở bản phát hành C01. Bỏ tích một mục thì hồ sơ quay về bản nháp P01."
 :"Hồ sơ NP01 đang ở bản nháp P01. Đủ 14 mục sẽ đổi sang bản phát hành C01.";
function paintHead(){
 const n=relN(),rv=released()?"C01":"P01";
 $("#relStamp").textContent=rv;$("#relStamp").classList.toggle("is-c",released());
 $("#relLead").textContent=lead();$("#relCount").textContent=n+" / "+REL.length;
 const b=$("#relBar");b.style.width=(n/REL.length*100)+"%";
 b.parentElement.setAttribute("aria-valuenow",n);b.parentElement.setAttribute("aria-valuetext",n+" trên "+REL.length+" mục");
 $("#relDone").innerHTML=released()?`<div class="banner ok">${icon("check")}<div><p>Đủ 14 mục: hồ sơ NP01 đổi sang bản C01.</p></div></div>`:"";
}
export function renderRelease(){
 $("#rel").innerHTML=REL.map((t,i)=>{const on=!!S.rel[i];
  return `<li><label class="tk${on?" is-done":""}"><input type="checkbox" data-r="${i}"${on?" checked":""}><span class="tk-main"><span class="tk-text"><b class="cond">${String(i+1).padStart(2,"0")}.</b> ${esc(t)}</span><span class="sr-only tk-sr">${on?" (đã xong)":""}</span></span></label></li>`}).join("");
 paintHead();
}
export function initRelease(){
 $("#rel").addEventListener("change",e=>{
  const r=e.target.dataset.r;if(r===undefined)return;
  const was=released();setVal("r:"+r,e.target.checked);
  const l=e.target.closest(".tk");l.classList.toggle("is-done",e.target.checked);l.querySelector(".tk-sr").textContent=e.target.checked?" (đã xong)":"";
  paintHead();
  if(!was&&released())toast("Đủ 14 mục: bộ hồ sơ NP01 đổi sang bản C01");else if(was&&!released())toast("Phiên bản trở về P01");
 });
 $("#relReset").addEventListener("click",async()=>{
  const ok=await confirmBox({title:"Bỏ tích cả 14 mục?",body:"Bản hồ sơ sẽ về P01.",focus:1,
   actions:[{label:"Bỏ tích",value:true,kind:"danger"},{label:"Giữ nguyên",value:false}]});
  if(!ok)return;
  REL.forEach((_,i)=>{if(S.rel[i])setVal("r:"+i,false)});
  renderRelease();toast("Đã bỏ tích, phiên bản về P01");
 });
}
