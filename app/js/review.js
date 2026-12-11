/* Màn Ôn tập (#on-tap) và thẻ Ôn tập trên Hôm nay. Hỏi lại câu trắc nghiệm đã lưu, không gọi API: chạy offline, không tốn phí. */
import {$,$$,esc,icon} from "./util.js";
import {S} from "./state.js";
import {INT,recordAnswer,dueList,quizN,nextDue,fmtDay} from "./learn.js";
import {openPanel} from "./ui-shell.js";

/* Thẻ nhỏ trên Hôm nay; chưa lưu câu nào thì không hiện */
// Tam giác sửa đổi (revision) như trên bản vẽ
const TRI='<svg class="rv-tri" viewBox="0 0 18 16" aria-hidden="true"><path d="M9 1.5 16.5 14.5h-15z"/></svg>';
export function reviewCard(){
 if(!quizN())return "";
 const n=dueList().length;
 return n?`<section class="rv-card is-due" aria-labelledby="rvH"><div class="rv-body"><h2 class="rv-h" id="rvH">${TRI}Ôn tập</h2><p><b>${n}</b> câu trắc nghiệm cần ôn hôm nay.</p></div><a class="btn btn-pri" href="#on-tap">Ôn ngay</a></section>`
 :`<section class="rv-card" aria-labelledby="rvH"><div class="rv-body"><h2 class="rv-h" id="rvH">${TRI}Ôn tập</h2><p class="hint">Hôm nay không có câu nào cần ôn. Câu kế tiếp đến hạn ngày ${fmtDay(nextDue())}.</p></div></section>`;
}

let ses=null;   // lượt ôn: danh sách mã chốt lúc mở màn, vị trí, số câu đúng
const L=k=>String.fromCharCode(65+k);
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const LEAD=`<p class="lead">Câu trắc nghiệm đã làm với gia sư được hỏi lại theo lịch: đúng thì lâu hơn mới hỏi lại (3, 7, 14, 30 ngày), sai thì hỏi lại ngày mai. Không cần mạng, không tốn phí.</p>`;

function paint(){
 const root=$("#review"),n=ses.ids.length;
 if(!n){
  root.innerHTML=LEAD+(quizN()
   ?`<p class="empty">Hôm nay không có câu nào cần ôn. Câu kế tiếp đến hạn ngày ${fmtDay(nextDue())}.</p><div class="row"><a class="btn" href="#hom-nay">Về Hôm nay</a></div>`
   :`<p class="empty">Chưa có câu nào để ôn. Mở gia sư, bấm “Tạo 3 câu trắc nghiệm”; câu đã làm được lưu ở đây để ôn lại.</p><div class="row"><button type="button" class="btn btn-pri" data-act="rv-tutor">Mở gia sư</button><a class="btn" href="#hom-nay">Về Hôm nay</a></div>`);
  return;
 }
 if(ses.i>=n){
  root.innerHTML=`<div class="banner ok">${icon("check")}<div><p id="rvSum" tabindex="-1">Xong lượt ôn: đúng <b>${ses.right} / ${n}</b> câu.${ses.right<n?" Câu sai sẽ được hỏi lại ngày mai.":""}</p><div class="row"><a class="btn btn-pri" href="#hom-nay">Về Hôm nay</a></div></div></div>`;
  $("#rvSum").focus({preventScroll:true});return;
 }
 const id=ses.ids[ses.i],x=S.quiz[id];
 if(!x){ses.i++;return paint()}   // câu vừa bị xóa (nạp file, xóa dữ liệu)
 const order=shuffle(x.o.map((_,j)=>j));
 root.innerHTML=LEAD+`<p class="rv-pos">Câu ${ses.i+1} / ${n} · Tuần ${id.split("-")[0]} · Mức nhớ ${x.b} / 5</p>
 <div class="q rv-q" data-id="${id}" data-a="${x.a}"><p class="q-t"><b>${esc(x.q)}</b></p><div class="opts">${order.map((j,k)=>`<button type="button" class="opt" data-j="${j}">${L(k)}. ${esc(x.o[j])}</button>`).join("")}</div><p class="why" hidden>${esc(x.why)}</p></div>
 <p class="rv-res" id="rvRes" role="status"></p>
 <div class="row" id="rvNext" hidden><button type="button" class="btn btn-pri" data-act="rv-next">${ses.i+1<n?"Câu tiếp":"Xem kết quả"}</button></div>`;
}
function pick(o){
 const q=o.closest(".rv-q");if(!q||q.dataset.done)return;q.dataset.done=1;
 const id=q.dataset.id,x=S.quiz[id];if(!x)return;
 const a=x.a,c=+o.dataset.j,ok=c===a;
 $$(".opt",q).forEach(b=>{b.disabled=true;if(+b.dataset.j===a){b.classList.add("ok");b.insertAdjacentHTML("beforeend",`<span class="opt-flag">${icon("check","ic-sm")} Đáp án đúng</span>`)}});
 if(!ok){o.classList.add("no");o.insertAdjacentHTML("beforeend",`<span class="opt-flag">Bạn chọn, chưa đúng</span>`)}
 $(".why",q).hidden=!x.why;
 const r=recordAnswer(x,+id.split("-")[0],c,id);
 if(ok)ses.right++;
 $("#rvRes").textContent=ok?`Đúng. Hỏi lại sau ${INT[(r?r.e.b:2)-1]} ngày${r?" (ngày "+fmtDay(r.e.due)+")":""}.`:"Chưa đúng. Câu này sẽ được hỏi lại ngày mai.";
 $("#rvRes").className="rv-res "+(ok?"is-ok":"is-no");
 $("#rvNext").hidden=false;$("#rvNext button").focus({preventScroll:true});
}

/* Mở màn: chốt danh sách câu đến hạn (câu vừa ôn xong không quay lại trong cùng lượt) */
export function renderReview(){ses={ids:dueList(),i:0,right:0};paint()}

export function initReview(){
 $("#review").addEventListener("click",e=>{
  const o=e.target.closest(".opt");if(o)return pick(o);
  const b=e.target.closest("[data-act]");if(!b)return;
  if(b.dataset.act==="rv-next"){ses.i++;paint();const f=$("#review .opt");if(f)f.focus({preventScroll:true})}
  else if(b.dataset.act==="rv-tutor")openPanel("tutor",{from:b});
 });
}
