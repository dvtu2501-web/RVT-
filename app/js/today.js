/* Màn Hôm nay: tuần đang học, tích việc, ghi chú, sang tuần */
import {$,$$,esc,on,emit,toast,icon,fillBars} from "./util.js";
import {S,SET,saveSet,W,STAGES,setVal,wDone,streak,flags} from "./state.js";
import {makeLinker} from "./terms.js";
import {installOffered,promptInstall,dismissInstall} from "./install.js";
import {reviewCard} from "./review.js";
import {isOnline} from "./net.js";

const key=(w,i)=>w[1]+"-"+i;
/* Mức chi tiết của bài: Gọn = gập hết các khối, Vừa = mặc định (mở khối đáng mở), Đủ = mở hết */
const isOpen=(lvl,def)=>lvl==="du"||(lvl==="vua"&&def);
export const detailLevel=()=>SET.detail;
/* Mức đang chọn có khớp với thực tế không (người dùng tự gập hay mở từng khối thì không còn khớp) */
export const detailMatches=()=>{const lvl=SET.detail;return $$("#today details.fold").every(d=>d.open===isOpen(lvl,d.dataset.def==="1"))};
export const anyFoldOpen=()=>$$("#today details.fold").some(d=>d.open);
export function setDetail(lvl){
 if(!["gon","vua","du"].includes(lvl))return;
 SET.detail=lvl;saveSet();
 $$("#today details.fold").forEach(d=>{d.open=isOpen(lvl,d.dataset.def==="1")});
 emit("detail");
}
const weekBtn=(w,dir,where)=>{
 const t=dir<0?W[w[1]-1]:W[w[1]+1],off=!t;
 return `<button type="button" class="btn btn-wk" data-act="${dir<0?"prev":"next"}" data-where="${where}"${off?' aria-disabled="true"':""}>${dir<0?icon("chev-l","ic-sm")+`<span>${off?"Tuần trước":"Tuần "+t[1]}</span>`:`<span>${off?"Tuần sau":"Tuần "+t[1]}</span>`+icon("chev-r","ic-sm")}</button>`;
};
function banners(){
 let h="";
 if(flags.saveFailed)h+=`<div class="banner danger" role="alert">${icon("warn")}<div><p>Không lưu được vào máy này. Hãy xuất file sao lưu ở Cài đặt.</p></div></div>`;
 if(installOffered())h+=`<div class="banner info">${icon("info")}<div><p>Cài app vào máy để mở nhanh hơn và học được cả khi mất mạng.</p><div class="row"><button type="button" class="btn btn-pri btn-sm" data-act="install">Cài app</button><button type="button" class="btn btn-sm" data-act="dismiss-install">Để sau</button></div></div></div>`;
 return h;
}
function doneCard(w){
 const n=w[3].length;if(wDone(w)<n)return "";
 const last=w[1]===W.length-1;
 return `<div class="banner ok">${icon("check")}<div><p>${last?`Xong tuần ${w[1]}. Kiểm tra mục Đầu ra, rồi sang mục <a href="#phat-hanh">Phát hành</a>.`:`Xong tuần ${w[1]}. Kiểm tra mục Đầu ra rồi sang tuần ${w[1]+1}.`}</p>${last?"":`<div class="row"><button type="button" class="btn btn-pri" data-act="next">Sang tuần ${w[1]+1}</button></div>`}</div></div>`;
}
/* Hướng dẫn kèm tuần (guide.js). Mỗi dòng có nhãn chữ + icon, không dựa vào màu. */
const TIP={loi:["warn","Lỗi hay gặp"],meo:["tip","Mẹo"],kt:["check","Kiểm tra"]};
const FIG_SRC={"tu-ve":"Sơ đồ: Revit Residence Lab","tu-chup":"Ảnh: bạn tự chụp"};
const safeImg=s=>typeof s==="string"&&/^img\/[\w.\/-]+$/.test(s)&&!s.includes("..");
const safeUrl=s=>typeof s==="string"&&/^https:\/\//.test(s);
const EXT=` target="_blank" rel="noopener noreferrer"`;
export const guideOf=w=>{const g=(window.RRL_GUIDE||{})[w[1]];return g&&((g.tips||[]).length||(g.figs||[]).length||(g.vids||[]).length)?g:null};
function figHtml(f){
 if(!f||!safeImg(f.src))return "";
 let src;
 if(f.by==="autodesk")src=safeUrl(f.from)?`Ảnh: Autodesk Revit Help · CC BY-NC-SA 3.0 · <a href="${esc(f.from)}"${EXT}>Trang gốc<span class="sr-only"> (mở tab mới)</span></a>`:"Ảnh: Autodesk Revit Help · CC BY-NC-SA 3.0";
 else src=esc(FIG_SRC[f.by]||"");
 return `<figure class="gfig"><a class="gfig-a" href="${esc(f.src)}"${EXT} aria-label="Mở ảnh gốc: ${esc(f.alt||"")} (tab mới)"><img src="${esc(f.src)}" width="${+f.w||0}" height="${+f.h||0}" alt="${esc(f.alt||"")}" loading="lazy" decoding="async"></a><figcaption><span class="gfig-cap">${esc(f.cap||"")}</span>${src?`<span class="gfig-src">${src}</span>`:""}<span class="gfig-zoom" aria-hidden="true">Bấm ảnh để xem cỡ lớn</span></figcaption></figure>`;
}
function guideHtml(g,lnk,open,def){
 const tips=(g.tips||[]).filter(t=>TIP[t[0]]).map(([k,txt])=>`<li class="gtip gtip-${k}"><span class="gtip-l">${icon(TIP[k][0],"ic-sm")}<span>${TIP[k][1]}<span class="sr-only">:</span></span></span><span class="gtip-t">${lnk(txt)}</span></li>`).join("");
 const figs=(g.figs||[]).map(figHtml).join("");
 const vids=(g.vids||[]).filter(v=>v&&safeUrl(v.url)).map(v=>`<li><a class="gvid" href="${esc(v.url)}"${EXT}>${icon("ext","ic-sm")}<span class="gvid-m"><span class="gvid-t">${esc(v.t)}<span class="sr-only"> (mở tab mới)</span></span><span class="gvid-c">${esc(v.ch||"")}</span></span><span class="gvid-n">cần mạng</span></a></li>`).join("");
 return `<details class="fold" id="guide" data-def="${def?1:0}"${open?" open":""}><summary>Hướng dẫn</summary><div class="fold-body">${tips?`<ul class="gtips">${tips}</ul>`:""}${figs?`<div class="gfigs">${figs}</div>`:""}${vids?`<h2 class="gh">Video tham khảo</h2><p class="hint gvid-off" id="gvidOff"${isOnline()?" hidden":""}>Đang không có mạng: cần có mạng mới xem được video.</p><ul class="gvids">${vids}</ul>`:""}</div></details>`;
}
const progressHtml=w=>{
 const d=wDone(w),n=w[3].length,s=streak();
 return `<div class="progress" role="progressbar" aria-label="Tiến độ tuần ${w[1]}" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${d}" aria-valuetext="${d} trên ${n} việc"><i data-pct="${d/n*100}"></i></div>
 <p class="prog-txt"><b>${d} / ${n}</b> việc</p>
 <p class="streak">${s>0?`Học liên tiếp <b>${s}</b> ngày`:"Chưa có chuỗi ngày học"}</p>`;
};

export function renderToday(){
 flushNote();
 const w=W[S.cur],st=STAGES[w[0]],d0=wDone(w),lnk=makeLinker();
 const next=w[3].findIndex((_,i)=>!S.done[key(w,i)]);
 // Thứ tự gắn thuật ngữ: việc, bài tập, đầu ra (mỗi thuật ngữ chỉ gạch lần đầu)
 const tasks=w[3].map((t,i)=>{const on=!!S.done[key(w,i)];
  return `<li><label class="tk${on?" is-done":""}${i===next?" is-next":""}"><span class="tk-no" aria-hidden="true">${w[1]}.${i+1}</span><input type="checkbox" data-k="${key(w,i)}"${on?" checked":""}><span class="tk-main"><span class="tk-tag">Việc tiếp theo</span><span class="tk-text">${lnk(t)}</span><span class="sr-only tk-sr">${on?" (đã xong)":""}</span></span></label></li>`}).join("");
 const np=lnk(w[4]),out=lnk(w[5]),g=guideOf(w);
 $("#today").innerHTML=`
 <div id="tdBanners">${banners()}</div>
 <header class="wk-head tblock">
  <div class="tb-c tb-stage"><span class="tb-l">Giai đoạn ${st[0]}<span class="sr-only">:</span></span><span class="tb-v">${esc(st[1])}</span></div>
  <div class="tb-c tb-name"><span class="tb-l" aria-hidden="true">Tên bài</span><h1 class="wk-title" id="weekTitle" tabindex="-1"><span class="sr-only">Tuần ${w[1]}: </span>${esc(w[2])}</h1></div>
  <div class="tb-c tb-no" aria-hidden="true"><span class="tb-l">Tuần</span><span class="tb-big">${String(w[1]).padStart(2,"0")}</span><span class="tb-of">/ ${String(W.length-1).padStart(2,"0")}</span></div>
  <div class="tb-c tb-prog prog-row" id="wkProg">${progressHtml(w)}</div>
  <div class="tb-c tb-nav wk-nav">${weekBtn(w,-1,"top")}${weekBtn(w,1,"top")}</div>
 </header>
 ${w[1]<=3?`<div class="banner info beg">${icon("info")}<div><p>Mới bắt đầu với Revit? Chạm vào chữ gạch chân chấm để xem nghĩa.</p></div></div>`:""}
 <ul class="tasks" id="tasks">${tasks}</ul>
 ${g?guideHtml(g,lnk,isOpen(SET.detail,true),true):""}
 <div id="wkDone">${doneCard(w)}</div>
 <div id="tdReview">${reviewCard()}</div>
 <hr class="dim">
 <details class="fold" data-def="${d0===0?1:0}"${isOpen(SET.detail,d0===0)?" open":""}><summary>Bài tập NP01</summary><div class="fold-body">${np}</div></details>
 <details class="fold" data-def="0"${isOpen(SET.detail,false)?" open":""}><summary>Đầu ra để qua tuần</summary><div class="fold-body">${out}</div></details>
 <details class="fold" data-def="${S.notes[w[1]]?1:0}"${isOpen(SET.detail,!!S.notes[w[1]])?" open":""}><summary>Ghi chú của bạn</summary><div class="fold-body"><label class="sr-only" for="note">Ghi chú tuần ${w[1]}</label><textarea id="note" maxlength="20000" data-wk="${w[1]}" placeholder="Lệnh hay quên, lỗi gặp phải, mẹo tự tìm ra…">${esc(S.notes[w[1]]||"")}</textarea><p class="saved" id="noteMsg"></p><p class="saved is-err" id="noteErr" role="alert"></p></div></details>
 <div class="wk-nav wk-foot">${weekBtn(w,-1,"foot")}${weekBtn(w,1,"foot")}</div>`;
 fillBars($("#today"));
 emit("detail");
}

/* Cập nhật tại chỗ khi tích việc, để không mất tiêu điểm */
function refresh(){
 const w=W[S.cur],labels=$$("#tasks .tk");let next=-1;
 labels.forEach((l,i)=>{const on=!!S.done[key(w,i)];l.classList.toggle("is-done",on);l.querySelector(".tk-sr").textContent=on?" (đã xong)":"";if(!on&&next<0)next=i});
 labels.forEach((l,i)=>l.classList.toggle("is-next",i===next));
 $("#wkProg").innerHTML=progressHtml(w);fillBars($("#wkProg"));$("#wkDone").innerHTML=doneCard(w);
}
/* focus:false khi gọi từ ô chọn tuần: tiêu điểm ở lại ô chọn để người dùng bàn phím chọn tiếp được */
export function goWeek(n,{focus=true}={}){
 n=Math.max(0,Math.min(W.length-1,n));if(n===S.cur)return;
 flushNote();
 setVal("cur",n);renderToday();window.scrollTo(0,0);if(focus)$("#weekTitle").focus({preventScroll:true});
}
/* Ghi chú: gõ xong 400 ms thì lưu; lưu ngay khi rời trang, đổi tuần */
let nt,pend=null;
function flushNote(){
 clearTimeout(nt);if(!pend)return;
 const {wk,val}=pend;pend=null;
 setVal("n:"+wk,val);
 // Chỉ báo trên ô ghi chú nếu nó vẫn là của đúng tuần vừa lưu
 const m=$("#noteMsg"),e=$("#noteErr"),ta=$("#note");
 if(m&&e&&ta&&ta.dataset.wk===String(wk)){
  e.textContent=flags.saveFailed?"Không lưu được ghi chú vào máy này. Hãy xuất file sao lưu ở Cài đặt.":"";
  m.textContent=flags.saveFailed?"":"Đã lưu trên máy";
 }
}
/* Chỉ ghi chú có thay đổi chưa lưu mới là "đang gõ": lúc đó nạp file không được vẽ lại màn */
export const busyTyping=()=>!!pend;

/* Vẽ lại màn Hôm nay sau khi dữ liệu đổi từ nơi khác (nhập file, xóa), giữ tiêu điểm, vị trí con trỏ và các mục đang mở */
export function reloadToday(){
 const a=document.activeElement,root=$("#today");
 const inToday=a&&root.contains(a);
 const f=inToday?{k:a.dataset&&a.dataset.k,id:a.id,note:a.id==="note",s:a.selectionStart,e:a.selectionEnd}:null;
 const open=$$("#today details").map(d=>d.open),y=window.scrollY;
 renderToday();
 $$("#today details").forEach((d,i)=>{if(i<open.length)d.open=open[i]});
 if(f){
  const el=f.k?$(`#today input[data-k="${f.k}"]`):f.id?document.getElementById(f.id):null;
  if(el&&root.contains(el)){el.focus({preventScroll:true});if(f.note&&f.s!=null)try{el.setSelectionRange(f.s,f.e)}catch(e){}}
 }
 window.scrollTo(0,y);
}
export function initToday(){
 const root=$("#today");
 root.addEventListener("click",e=>{
  const b=e.target.closest("[data-act]");if(!b)return;
  const act=b.dataset.act;
  if(act==="prev"||act==="next"){if(b.getAttribute("aria-disabled")==="true")return;goWeek(S.cur+(act==="prev"?-1:1))}
  else if(act==="install")promptInstall();
  else if(act==="dismiss-install")dismissInstall();
 });
 root.addEventListener("change",e=>{
  const k=e.target.dataset.k;if(k===undefined)return;
  setVal("d:"+k,e.target.checked);refresh();
  const w=W[S.cur];if(e.target.checked&&wDone(w)===w[3].length)toast(`Xong tuần ${w[1]}. Kiểm tra đầu ra rồi sang tuần sau.`);
 });
 root.addEventListener("input",e=>{
  if(e.target.id!=="note")return;
  pend={wk:W[S.cur][1],val:e.target.value};$("#noteMsg").textContent="Đang lưu…";$("#noteErr").textContent="";
  clearTimeout(nt);nt=setTimeout(flushNote,400);
 });
 // Sự kiện toggle không nổi bọt: bắt ở pha capture để ribbon và thanh View Control biết khối nào đang mở
 root.addEventListener("toggle",e=>{if(e.target.matches("details.fold"))emit("detail")},true);
 window.addEventListener("pagehide",flushNote);
 document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")flushNote()});
 // Ảnh lỗi (offline, chưa có trong cache): thay bằng ô chữ gọn. Sự kiện error không nổi bọt nên bắt ở pha capture.
 root.addEventListener("error",e=>{
  const im=e.target;if(!im||im.tagName!=="IMG"||!im.closest(".gfig"))return;
  const a=im.closest(".gfig-a"),ph=document.createElement("span");
  ph.className="gfig-off";ph.setAttribute("role","img");ph.setAttribute("aria-label","Ảnh cần mạng: "+(im.alt||""));
  ph.innerHTML=icon("img")+"<span>Ảnh cần mạng</span>";
  a.replaceChildren(ph);
 },true);
 const vidNote=()=>{const n=$("#gvidOff");if(n)n.hidden=isOnline()};
 window.addEventListener("online",vidNote);window.addEventListener("offline",vidNote);
 on("install",()=>{const b=$("#tdBanners");if(b)b.innerHTML=banners()});
 on("quiz",()=>{const r=$("#tdReview");if(r)r.innerHTML=reviewCard()});
 on("persist",()=>{const b=$("#tdBanners");if(b&&!!b.querySelector(".banner.danger")!==flags.saveFailed)b.innerHTML=banners()});
}
