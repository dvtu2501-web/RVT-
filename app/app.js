/* Revit Residence Lab: logic app (PWA, offline-first) */
(() => {
"use strict";
const {STAGES,W,LAW,FACTS,SRC,REL}=window.RRL_DATA;
const GL=window.RRL_GLOSS||{groups:[],items:[]};
const $=s=>document.querySelector(s);
const $$=s=>document.querySelectorAll(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const toast=(m)=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove("on"),2600)};

/* ---------- Trạng thái và lưu cục bộ ----------
   Mỗi giá trị có dấu thời gian riêng trong S.t để gộp giữa các máy: mục sửa sau thắng. */
const KEY="rrl-state",SKEY="rrl-settings",BKEY="rrl-bep";
let BEP=null;try{BEP=JSON.parse(localStorage.getItem("rrl-bep")||"null")}catch(e){}
const blank=()=>({v:1,done:{},rel:{},notes:{},days:{},cur:0,t:{}});
let S=blank();
try{S=Object.assign(blank(),JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(e){}
let SET={model:"claude-sonnet-5-5",remTime:"20:00",remOn:false,theme:"auto",apiBase:"",token:"",lastSync:0,lastNotified:""};
try{Object.assign(SET,JSON.parse(localStorage.getItem(SKEY)||"{}"))}catch(e){}
// Bản cũ từng lưu khóa API trên máy: xóa đi, khóa giờ chỉ nằm trong Worker
if("apiKey" in SET||"syncUrl" in SET||"syncTok" in SET){delete SET.apiKey;delete SET.syncUrl;delete SET.syncTok;try{localStorage.setItem(SKEY,JSON.stringify(SET))}catch(e){}}
const saveSet=()=>{try{localStorage.setItem(SKEY,JSON.stringify(SET))}catch(e){}};
let pendingSync=false;
function persist(){
 try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast("Không lưu được trên máy này (bộ nhớ đầy?)")}
 pendingSync=true;scheduleSync();pushMeta();
}
function setVal(key,val){
 const now=Date.now();S.t[key]=now;
 const [kind,id]=key.includes(":")?[key.slice(0,key.indexOf(":")),key.slice(key.indexOf(":")+1)]:[key,""];
 if(kind==="d")S.done[id]=val;else if(kind==="r")S.rel[id]=val;else if(kind==="n")S.notes[id]=val;
 else if(kind==="day")S.days[id]=val;else if(kind==="cur")S.cur=val;
 if(kind==="d"&&val){const d=today();if(!S.days[d]){S.days[d]=1;S.t["day:"+d]=now}}
 persist();
}
function readVal(st,key){
 const i=key.indexOf(":"),kind=i<0?key:key.slice(0,i),id=key.slice(i+1);
 return kind==="d"?st.done[id]:kind==="r"?st.rel[id]:kind==="n"?st.notes[id]:kind==="day"?st.days[id]:kind==="cur"?st.cur:undefined;
}
function merge(remote){
 if(!remote||typeof remote!=="object"||!remote.t)return false;
 let changed=false;
 for(const k of Object.keys(remote.t)){
  if((remote.t[k]||0)>(S.t[k]||0)){
   const v=readVal(remote,k),i=k.indexOf(":"),kind=i<0?k:k.slice(0,i),id=k.slice(i+1);
   if(kind==="d")S.done[id]=v;else if(kind==="r")S.rel[id]=v;else if(kind==="n")S.notes[id]=v;
   else if(kind==="day")S.days[id]=v;else if(kind==="cur")S.cur=Math.max(0,Math.min(W.length-1,+v||0));
   S.t[k]=remote.t[k];changed=true;
  }
 }
 return changed;
}

/* ---------- Số liệu tiến độ ---------- */
const TOTAL=W.reduce((a,w)=>a+w[3].length,0);
const wDone=w=>w[3].filter((_,i)=>S.done[w[1]+"-"+i]).length;
const allDone=()=>W.reduce((a,w)=>a+wDone(w),0);
const relN=()=>REL.filter((_,i)=>S.rel[i]).length;
const released=()=>relN()===REL.length;
function streak(){
 let n=0;const d=new Date();
 const key=x=>x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
 if(!S.days[key(d)])d.setDate(d.getDate()-1);
 while(S.days[key(d)]){n++;d.setDate(d.getDate()-1)}
 return n;
}

/* ---------- Vẽ khung tên và dải giai đoạn ---------- */
function paintTop(){
 const d=allDone(),p=Math.round(d/TOTAL*100);
 $("#tbPct").textContent=p+"%";
 $("#tbDone").textContent=d+" / "+TOTAL+" việc";
 $("#tbNow").textContent="Tuần "+S.cur;
 $("#tbStreak").textContent=streak()+" ngày";
 const rv=released()?"C01":"P01";
 for(const el of [$("#tbRev"),$("#relRev")]){el.textContent=rv;el.classList.toggle("c",released())}
 $("#totalBar").style.width=(d/TOTAL*100)+"%";
 $("#totalTxt").textContent=d+" / "+TOTAL;
 $("#strip").innerHTML=STAGES.map((s,k)=>{
  const ws=W.filter(w=>w[0]===k),n=ws.reduce((a,w)=>a+w[3].length,0),dn=ws.reduce((a,w)=>a+wDone(w),0);
  const first=ws[0][1],last=ws[ws.length-1][1],cur=W[S.cur][0]===k;
  return `<button class="stg${cur?" on":""}" data-w="${first}" aria-label="Giai đoạn ${s[0]}: ${esc(s[1])}, ${dn} trên ${n} việc"><span class="no">${s[0]}</span><span class="nm">${esc(s[1])}</span><span class="wk">${first===last?"Tuần "+first:"Tuần "+first+"–"+last} · ${dn}/${n}</span><span class="bar"><i style="width:${n?dn/n*100:0}%"></i></span></button>`}).join("");
 const rn=relN();$("#relCount").textContent=rn+" / "+REL.length;$("#relBar").style.width=(rn/REL.length*100)+"%";
}

function paintList(){
 let h="",st=-1;
 W.forEach(w=>{
  if(w[0]!==st){st=w[0];const ws=W.filter(x=>x[0]===st),n=ws.reduce((a,x)=>a+x[3].length,0),dn=ws.reduce((a,x)=>a+wDone(x),0);
   h+=`<h3><span>${STAGES[st][0]} · ${esc(STAGES[st][1])}</span><span class="bar"><i style="width:${dn/n*100}%"></i></span></h3>`}
  const d=wDone(w),n=w[3].length;
  h+=`<button class="wb${w[1]===S.cur?" on":""}${d===n?" full":""}" data-w="${w[1]}"${w[1]===S.cur?' aria-current="true"':""}><span class="n">T${w[1]}</span><span class="t">${esc(w[2])}</span><span class="c">${d===n?"Xong":d+"/"+n}</span></button>`;
 });
 $("#weekList").innerHTML=h;
 const on=$("#weekList .wb.on");if(on){const L=$("#weekList");if(on.offsetTop<L.scrollTop||on.offsetTop>L.scrollTop+L.clientHeight-50)L.scrollTop=on.offsetTop-80}
}

/* ---------- Thuật ngữ trong bài ----------
   Mỗi thuật ngữ chỉ gạch chân ở lần xuất hiện đầu tiên trong tuần. Khớp đúng chữ hoa, chữ thường như trong từ điển. */
const TKEYS=[];GL.items.forEach((g,i)=>[g[0],...(g[4]||[])].forEach(k=>TKEYS.push([k,i])));
TKEYS.sort((a,b)=>b[0].length-a[0].length);
const TMAP=new Map(TKEYS);
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\\/]/g,"\\$&");
const TRE=TKEYS.length?new RegExp("(?<![\\p{L}\\p{N}_])("+TKEYS.map(k=>reEsc(k[0])).join("|")+")(?![\\p{L}\\p{N}_])","gu"):null;
let seen=new Set();
const lnk=s=>!TRE?esc(s):esc(s).replace(TRE,m=>{const i=TMAP.get(m);if(i===undefined||seen.has(i))return m;seen.add(i);
 return `<button type="button" class="term" data-g="${i}" aria-haspopup="dialog" title="Xem nghĩa: ${esc(GL.items[i][1])}">${m}</button>`});

function metaLine(){const w=W[S.cur];return `Giai đoạn ${STAGES[w[0]][0]} · ${STAGES[w[0]][1]} · ${wDone(w)}/${w[3].length} việc đã xong`}
function paintWeek(){
 const w=W[S.cur];seen=new Set();
 $("#week").innerHTML=`
 <h2>Tuần ${w[1]}: ${esc(w[2])}</h2>
 <div class="meta" id="wmeta">${esc(metaLine())}</div>
 ${w[1]<=3?'<div class="beg">Mới bắt đầu với Revit? Chạm vào chữ gạch chân để xem nghĩa.</div>':""}
 <div class="sec"><h3>Việc cần học</h3>${w[3].map((t,i)=>{const k=w[1]+"-"+i,on=!!S.done[k];
  return `<label class="tk${on?" done":""}"><input type="checkbox" data-k="${k}"${on?" checked":""}><span>${lnk(t)}</span></label>`}).join("")}</div>
 <div class="sec"><h3>Bài tập trên nhà phố NP01</h3><div class="ex">${lnk(w[4])}</div></div>
 <div class="sec"><h3>Đầu ra để qua tuần</h3><p style="margin:0">${lnk(w[5])}</p></div>
 <div class="sec"><h3>Ghi chú của bạn</h3><textarea id="note" placeholder="Lệnh hay quên, lỗi gặp phải, mẹo tự tìm ra…">${esc(S.notes[w[1]]||"")}</textarea><div class="saved" id="noteMsg"></div></div>
 <div class="sec" id="tutor"><h3>Gia sư AI</h3>
  <p class="hint" style="margin-top:0">Hỏi theo bài tuần ${w[1]}. Gia sư biết bạn đang học gì, bài tập NP01 và quy ước mã BEP.</p>
  <textarea id="ask" maxlength="1500" placeholder="Ví dụ: vì sao tường của tôi không join với sàn?"></textarea>
  <div class="row"><button class="btn pri" id="askBtn">Hỏi</button><button class="btn" id="quizBtn">Tạo 3 câu trắc nghiệm</button></div>
  <div id="ansBox"></div><div id="quizBox"></div>
 </div>
 <div class="nav2"><button class="btn" id="prev"${S.cur===0?" disabled":""}>‹ Tuần trước</button><button class="btn" id="next"${S.cur===W.length-1?" disabled":""}>Tuần sau ›</button></div>`;
}

/* ---------- Tra mã ---------- */
function hl(text,q){const s=esc(text);if(!q)return s;const i=text.toLowerCase().indexOf(q);if(i<0)return s;
 return esc(text.slice(0,i))+"<mark>"+esc(text.slice(i,i+q.length))+"</mark>"+esc(text.slice(i+q.length))}
function paintCodes(){
 const q=($("#q").value||"").trim().toLowerCase();
 if(!BEP){$("#codes").innerHTML=`<div class="locked-note">Bảng mã BEP nằm trên máy chủ của bạn và chỉ tải được khi đã kết nối bằng mã riêng.${navigator.onLine?"":" Đang offline: kết nối mạng rồi mở lại thẻ này."}</div>`;$("#bepSrc").textContent="BEP Archivina";return}
 $("#bepSrc").textContent=BEP.source||"BEP Archivina";
 $("#codes").innerHTML=BEP.groups.map(g=>{
  const gm=q&&g[0].toLowerCase().includes(q);
  const rows=g[1].filter(r=>!q||gm||(r[0]+" "+r[1]).toLowerCase().includes(q));
  if(!rows.length)return"";
  return `<div class="card" style="padding:16px 18px"><h3 style="font-size:20px">${hl(g[0],q)}</h3><table><tbody>${rows.map(r=>`<tr><td><code>${hl(r[0],q)}</code></td><td>${hl(r[1],q)}</td></tr>`).join("")}</tbody></table><p class="hint">Ví dụ: <span class="code">${esc(g[2])}</span></p></div>`}).join("")
  ||`<p class="hint">Không có mã nào khớp “${esc(q)}”.</p>`;
}

/* ---------- Pháp lý ---------- */
const nlinks=s=>esc(s).replace(/\bN([1-9])\b/g,(m,d)=>`<a class="nref" href="#src-N${d}" data-n="N${d}">N${d}</a>`);
function paintLaw(){
 $("#law").innerHTML=`<thead><tr><th>Giai đoạn</th><th>Nội dung</th><th>Bắt buộc?</th><th>Căn cứ</th></tr></thead><tbody>${LAW.map(r=>`<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${nlinks(r[3])}</td></tr>`).join("")}</tbody>`;
 $("#facts").innerHTML=FACTS.map(f=>`<div class="card" style="padding:16px 18px"><h3 style="font-size:20px">${esc(f[0])}</h3><p style="margin:8px 0">${esc(f[1])}</p><p class="hint" style="margin:0">${nlinks(f[2])}</p></div>`).join("");
 $("#src").innerHTML=`<thead><tr><th>Mã</th><th>Nguồn</th><th>Nội dung đã lấy</th><th>Mức độ đọc</th></tr></thead><tbody>${SRC.map(r=>`<tr id="src-${r[0]}"><td><span class="code">${r[0]}</span></td><td><a href="${esc(r[2])}" target="_blank" rel="noopener">${esc(r[1])}</a><div class="hint" style="margin:2px 0 0">Dùng ở: ${esc(r[5])}</div></td><td>${esc(r[4])}</td><td>${esc(r[3])}</td></tr>`).join("")}</tbody>`;
}

/* ---------- Checklist phát hành ---------- */
function paintRel(){
 const half=Math.ceil(REL.length/2),col=(a,o)=>`<div class="card" style="padding:8px 18px">${a.map((t,j)=>{const i=j+o,on=!!S.rel[i];return `<label class="tk${on?" done":""}" style="${j?"":"border-top:0"}"><input type="checkbox" data-r="${i}"${on?" checked":""}><span><b>${String(i+1).padStart(2,"0")}.</b> ${esc(t)}</span></label>`}).join("")}</div>`;
 $("#rel").innerHTML=col(REL.slice(0,half),0)+col(REL.slice(half),half);
}

/* ---------- Điều hướng ---------- */
const VIEWS=["lo-trinh","tu-dien","tra-ma","phap-ly","phat-hanh","cai-dat"];
function route(){
 const h=location.hash.slice(1);
 const v=VIEWS.includes(h)?h:h.startsWith("src-")?"phap-ly":"lo-trinh";
 $$(".view").forEach(e=>e.classList.toggle("on",e.id==="v-"+v));
 $$(".tabs a").forEach(a=>{const on=a.dataset.v===v;a.classList.toggle("on",on);on?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current")});
}
function go(n,scroll=true){
 n=Math.max(0,Math.min(W.length-1,n));if(n!==S.cur)setVal("cur",n);
 paintTop();paintList();paintWeek();
 if(location.hash&&location.hash!=="#lo-trinh")location.hash="lo-trinh";
 if(scroll)$("#week").scrollIntoView({block:"start",behavior:"smooth"});
}
function repaintAll(){paintTop();paintList();paintWeek();paintRel()}

document.addEventListener("click",e=>{
 const tm=e.target.closest(".term");if(tm){e.preventDefault();openPop(+tm.dataset.g,tm);return}
 const nr=e.target.closest("[data-n]");
 if(nr){e.preventDefault();location.hash="phap-ly";route();const row=$("#src-"+nr.dataset.n);
  $$("#src tr").forEach(r=>r.style.background="");row.style.background="var(--redbg)";row.scrollIntoView({block:"center",behavior:"smooth"});return}
 const s=e.target.closest("[data-w]");if(s){go(+s.dataset.w);return}
 const id=e.target.closest("button")?.id;
 if(id==="prev")go(S.cur-1);
 else if(id==="next")go(S.cur+1);
 else if(id==="askBtn")ask();
 else if(id==="quizBtn")quiz();
 else if(id==="relReset"){if(confirm("Bỏ tích toàn bộ 14 mục checklist?")){REL.forEach((_,i)=>{if(S.rel[i])setVal("r:"+i,false)});paintRel();paintTop();toast("Đã bỏ tích, phiên bản về P01")}}
 const o=e.target.closest(".opt");if(o)pick(o);
});
document.addEventListener("change",e=>{
 const k=e.target.dataset.k,r=e.target.dataset.r;
 if(k!==undefined){setVal("d:"+k,e.target.checked);e.target.closest(".tk").classList.toggle("done",e.target.checked);
  paintTop();paintList();$("#wmeta").textContent=metaLine();
  const w=W[S.cur];if(e.target.checked&&wDone(w)===w[3].length)toast(`Xong tuần ${w[1]}. Kiểm tra đầu ra rồi sang tuần sau.`)}
 if(r!==undefined){const was=released();setVal("r:"+r,e.target.checked);e.target.closest(".tk").classList.toggle("done",e.target.checked);paintTop();
  if(!was&&released())toast("Đủ 14 mục: bộ hồ sơ NP01 đổi sang bản C01");else if(was&&!released())toast("Phiên bản trở về P01")}
});
let nt;
document.addEventListener("input",e=>{
 if(e.target.id==="note"){const wk=W[S.cur][1],val=e.target.value;$("#noteMsg").textContent="Đang lưu…";
  clearTimeout(nt);nt=setTimeout(()=>{setVal("n:"+wk,val);$("#noteMsg").textContent="Đã lưu trên máy"},400)}
 if(e.target.id==="q")paintCodes();
 if(e.target.id==="gq")paintGloss();
});
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"&&!$("#pop").hidden){e.preventDefault();closePop();return}
 if(e.target.closest("input,textarea,select")||e.altKey||e.ctrlKey||e.metaKey)return;
 if(!$("#v-lo-trinh").classList.contains("on"))return;
 if(e.key==="ArrowLeft")go(S.cur-1,false);else if(e.key==="ArrowRight")go(S.cur+1,false);
});
window.addEventListener("hashchange",route);

/* ---------- Khung giải thích thuật ngữ ---------- */
let popFrom=null;
function openPop(i,from){
 const g=GL.items[i];if(!g)return;popFrom=from||null;
 $("#popTitle").textContent=g[0];$("#popVn").textContent=g[1];$("#popTxt").textContent=g[2];
 $("#popMore").href="#g-"+i;$("#popMore").dataset.g=i;
 $("#pop").hidden=false;$("#popX").focus();
}
function closePop(){if($("#pop").hidden)return;$("#pop").hidden=true;if(popFrom&&document.contains(popFrom))popFrom.focus();popFrom=null}
$("#popX").addEventListener("click",closePop);
$("#popMore").addEventListener("click",e=>{e.preventDefault();const i=e.currentTarget.dataset.g;closePop();gFilter="";$("#gq").value="";
 location.hash="tu-dien";route();paintGloss();const el=$("#g-"+i);if(el){el.classList.add("flash");el.scrollIntoView({block:"center",behavior:"smooth"});setTimeout(()=>el.classList.remove("flash"),2500)}});
document.addEventListener("pointerdown",e=>{if(!$("#pop").hidden&&!e.target.closest("#pop,.term"))closePop()});

/* ---------- Thẻ Từ điển ---------- */
let gFilter="";
const norm=s=>s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/đ/g,"d");
function paintGloss(){
 const q=norm(($("#gq").value||"").trim());
 const hits=GL.items.map((g,i)=>[g,i]).filter(([g])=>(!gFilter||g[3]===gFilter)&&(!q||norm(g[0]+" "+g[1]+" "+g[2]+" "+(g[4]||[]).join(" ")).includes(q)));
 $("#gchips").innerHTML=[["","Tất cả"],...GL.groups.map(x=>[x,x])].map(([v,l])=>{const n=v?GL.items.filter(g=>g[3]===v).length:GL.items.length;
  return `<button type="button" class="chip" data-gf="${esc(v)}" aria-pressed="${gFilter===v}">${esc(l)} · ${n}</button>`}).join("");
 $("#gcount").textContent=hits.length+" / "+GL.items.length+" thuật ngữ";
 $("#gloss").innerHTML=GL.groups.map(gr=>{const it=hits.filter(([g])=>g[3]===gr);if(!it.length)return"";
  return `<section class="gsec"><h3>${esc(gr)}</h3><div class="gl">${it.map(([g,i])=>`<article class="gi" id="g-${i}"><h4>${esc(g[0])}<span class="vn">${esc(g[1])}</span></h4><p>${esc(g[2])}</p>${(g[4]||[]).length?`<p class="alt">Còn viết: ${g[4].map(esc).join(", ")}</p>`:""}</article>`).join("")}</div></section>`}).join("")
  ||`<p class="hint">Chưa có thuật ngữ “${esc($("#gq").value.trim())}”. Hỏi gia sư AI trong bài học.</p>`;
}
document.addEventListener("click",e=>{const c=e.target.closest("[data-gf]");if(c){gFilter=c.dataset.gf;paintGloss()}});

/* ---------- Chế độ sáng tối ---------- */
const THEMES={auto:"Tự động",light:"Sáng",dark:"Tối"};
function applyTheme(){
 const t=SET.theme||"auto";
 if(t==="auto")delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=t;
 $("#themeBtn").textContent="Giao diện: "+THEMES[t];
}
$("#themeBtn").addEventListener("click",()=>{const o=["auto","light","dark"];SET.theme=o[(o.indexOf(SET.theme)+1)%3];saveSet();applyTheme()});

/* ---------- Kết nối Worker ----------
   Mọi lời gọi AI và đồng bộ đi qua Cloudflare Worker; khóa Anthropic chỉ nằm trong secret của Worker. */
const apiBase=()=>(SET.apiBase||(window.RRL_CONFIG&&window.RRL_CONFIG.api)||"").replace(/\/+$/,"");
const connected=()=>!!(apiBase()&&SET.token);
async function api(path,opt={}){
 const res=await fetch(apiBase()+path,{...opt,cache:"no-store",headers:{"content-type":"application/json",authorization:"Bearer "+SET.token,...(opt.headers||{})}});
 if(!res.ok){let j={};try{j=await res.json()}catch(e){}
  throw Object.assign(new Error(j.message||j.error||("HTTP "+res.status)),{status:res.status,code:j.error})}
 return res;
}

/* ---------- Gia sư AI ---------- */
let busy=false;
const ctx=()=>{const w=W[S.cur];return `Bạn là gia sư Revit 2027 cho kiến trúc sư Việt Nam đang tự học để triển khai hồ sơ thiết kế bản vẽ thi công nhà ở riêng lẻ (dự án mẫu: nhà phố 4 tầng 5×20 m, mã NP01).
Học viên là người mới, chưa biết Revit, đã quen vẽ AutoCAD. Khi trả lời:
- Giải thích bằng lời thường, câu ngắn, tránh thuật ngữ chưa giải thích.
- So sánh với cách làm trong AutoCAD khi có thể (ví dụ Family giống block động, Link giống Xref, Sheet giống layout).
- Mỗi thuật ngữ hoặc tên lệnh tiếng Anh viết kèm nghĩa tiếng Việt trong ngoặc ở lần đầu nhắc tới, ví dụ "Level (cao độ tầng)".
Quy ước đặt tên theo BEP Archivina: Worker tự ghép bảng mã đầy đủ vào phía trên câu hỏi; số bản vẽ AC (phương án), ACD (thi công), phiên bản P01 nội bộ, C01 phát hành. Căn cứ pháp lý: Luật Xây dựng 135/2025/QH15, NĐ 217/2026/NĐ-CP, NĐ 207/2026/NĐ-CP.
Học viên đang ở tuần ${w[1]} (giai đoạn ${STAGES[w[0]][0]}: ${STAGES[w[0]][1]}): ${w[2]}.
Việc cần học: ${w[3].join("; ")}.
Bài tập NP01: ${w[4]}
Đầu ra: ${w[5]}
Ghi chú của học viên: ${(S.notes[w[1]]||"(chưa có)").slice(0,1500)}`};

function needConn(box){
 box.innerHTML=`<div class="ans">Gia sư cần mã riêng. Vào <a href="#cai-dat">Cài đặt › Kết nối máy chủ</a> để nhập.</div>`;
}
async function callClaude(prompt,{stream=false,onText,maxTokens=1500}={}){
 const res=await api("/ai",{method:"POST",body:JSON.stringify({prompt,model:SET.model||"claude-sonnet-5-5",max_tokens:maxTokens,stream})});
 if(!stream)return (await res.json()).text||"";
 const rd=res.body.getReader(),dec=new TextDecoder();let buf="",out="";
 for(;;){const {done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});
  let i;while((i=buf.indexOf("\n"))>=0){const line=buf.slice(0,i).trim();buf=buf.slice(i+1);
   if(!line.startsWith("data:"))continue;let ev;try{ev=JSON.parse(line.slice(5))}catch(e){continue}
   if(ev.type==="content_block_delta"&&ev.delta?.type==="text_delta"){out+=ev.delta.text;onText&&onText(out)}
   if(ev.type==="error")throw new Error(ev.error?.message||"Lỗi luồng")}}
 return out;
}
const errMsg=err=>!navigator.onLine?"Đang offline. Gia sư cần mạng; tiến độ vẫn lưu bình thường."
 :err&&err.status===401?"Mã riêng không đúng. Kiểm tra lại trong Cài đặt."
 :err&&err.code==="daily_limit"?err.message+". Mai hỏi tiếp, hoặc tăng DAILY_AI_LIMIT trong Worker."
 :err&&err.code==="minute_limit"?"Bạn đang hỏi nhanh quá. Đợi khoảng 1 phút rồi hỏi lại."
 :err&&err.code==="ai_no_credit"?"Khóa API Claude đã hết tiền. Nạp thêm ở console.anthropic.com › Billing rồi hỏi lại."
 :err&&err.code==="ai_key_invalid"?"Khóa API Claude sai hoặc đã bị xóa. Tạo khóa mới ở console.anthropic.com rồi sửa secret ANTHROPIC_API_KEY trong Worker."
 :err&&(err.code==="ai_busy"||err.status===429)?"Claude đang bận. Đợi một chút rồi hỏi lại."
 :err&&err.code==="ai_overloaded"?"Máy chủ Claude đang quá tải. Thử lại sau ít phút."
 :err&&err.code==="prompt_too_long"?"Câu hỏi hoặc ghi chú tuần này quá dài. Rút ngắn rồi hỏi lại."
 :err&&err.code==="ai_not_configured"?"Worker chưa có secret ANTHROPIC_API_KEY."
 :err instanceof TypeError?"Máy chủ (Worker) không trả lời. Tiến độ vẫn lưu trên máy. Thử lại sau ít phút; nếu vẫn lỗi, mở địa chỉ Worker thêm /health để kiểm tra."
 :"Chưa hỏi được gia sư lúc này"+(err&&err.message?": "+err.message:".");

async function ask(){
 const q=$("#ask").value.trim(),box=$("#ansBox");if(!q||busy)return;
 if(!connected())return needConn(box);
 busy=true;$("#askBtn").disabled=true;
 box.innerHTML='<div class="ans">Gia sư đang trả lời…</div>';const a=box.firstChild;
 const prompt=ctx()+"\n\nCâu hỏi của học viên: "+q+"\n\nTrả lời bằng tiếng Việt, ngắn gọn, cụ thể theo thao tác Revit 2027 (đường dẫn menu, tên lệnh tiếng Anh). Gắn với bài tập NP01 khi phù hợp. Nếu không chắc chi tiết của Revit 2027 hoặc văn bản pháp lý, nói rõ. Tối đa khoảng 8 câu. Nếu là thao tác, viết thành các bước đánh số 1, 2, 3. Không dùng ký hiệu #, *, **.";
 try{
  const t=await callClaude(prompt,{stream:true,onText:t=>{a.textContent=t}});if(!t)a.textContent="(Không có câu trả lời)";
 }catch(err){a.textContent=errMsg(err)}
 busy=false;$("#askBtn").disabled=false;
}
function parseQuiz(v){
 if(typeof v==="string"){const i=v.indexOf("["),j=v.lastIndexOf("]");v=i>=0&&j>i?JSON.parse(v.slice(i,j+1)):[]}
 return (Array.isArray(v)?v:[]).filter(x=>x&&x.q&&Array.isArray(x.o)&&x.o.length>=2).slice(0,3);
}
async function quiz(){
 const box=$("#quizBox");if(busy)return;
 if(!connected())return needConn(box);
 busy=true;$("#quizBtn").disabled=true;box.innerHTML='<p class="hint">Đang soạn câu hỏi…</p>';
 const prompt=ctx()+"\n\nSoạn đúng 3 câu hỏi trắc nghiệm tiếng Việt kiểm tra bài tuần này, bám vào việc cần học và bài tập NP01. Mỗi câu 4 lựa chọn, đúng một đáp án, đáp án đúng đặt ở vị trí ngẫu nhiên. Chỉ trả về JSON, không kèm chữ nào khác: [{\"q\":\"câu hỏi\",\"o\":[\"A\",\"B\",\"C\",\"D\"],\"a\":0,\"why\":\"giải thích ngắn\"}]";
 try{
  const qs=parseQuiz(await callClaude(prompt,{maxTokens:1200}));
  box.innerHTML=qs.map((x,i)=>`<div class="q" data-a="${+x.a}"><b>${i+1}. ${esc(x.q)}</b><div class="opts">${x.o.map((o,j)=>`<button class="opt" data-j="${j}">${String.fromCharCode(65+j)}. ${esc(o)}</button>`).join("")}</div><div class="why" hidden>${esc(x.why||"")}</div></div>`).join("")+(qs.length?'<div class="score" id="score" hidden></div>':'<p class="hint">Chưa soạn được câu hỏi, thử lại.</p>');
 }catch(err){box.innerHTML=`<p class="hint">${esc(errMsg(err))}</p>`}
 busy=false;$("#quizBtn").disabled=false;
}
function pick(o){
 const q=o.closest(".q");if(q.dataset.done)return;q.dataset.done=1;const a=+q.dataset.a,ok=+o.dataset.j===a;q.dataset.ok=ok?1:0;
 q.querySelectorAll(".opt").forEach(b=>{if(+b.dataset.j===a)b.classList.add("ok")});if(!ok)o.classList.add("no");q.querySelector(".why").hidden=false;
 const all=$$("#quizBox .q"),done=[...all].filter(x=>x.dataset.done);
 if(done.length===all.length){const s=$("#score"),n=done.filter(x=>x.dataset.ok==="1").length;s.hidden=false;s.textContent=`Đúng ${n}/${all.length}`+(n===all.length?". Đủ để qua tuần.":". Đọc lại phần giải thích rồi thử bộ câu mới.")}
}

/* ---------- Đồng bộ khi có mạng ---------- */
let syncT,syncing=false;
function paintNet(msg){
 const n=$("#net");
 if(!navigator.onLine){n.textContent="Offline · đã lưu trên máy";n.classList.add("off");return}
 n.classList.remove("off");
 n.textContent=msg||(connected()?(pendingSync?"Chờ đồng bộ":"Đã đồng bộ"):"Đã lưu trên máy");
}
function scheduleSync(){paintNet();clearTimeout(syncT);syncT=setTimeout(sync,1500)}
async function sync(manual){
 if(syncing){again=true;return}
 if(!connected()){paintNet();if(manual)$("#syncMsg").textContent="Chưa kết nối máy chủ: nhập địa chỉ máy chủ và mã riêng ở thẻ Kết nối máy chủ.";return}
 if(!navigator.onLine){paintNet();regBgSync();return}
 syncing=true;again=false;paintNet("Đang đồng bộ…");
 try{
  // Worker gộp bản gửi lên với bản trong KV rồi trả về bản đã gộp
  const res=await api("/sync",{method:"PUT",body:JSON.stringify({app:"revit-residence-lab",updated:Date.now(),state:S})});
  const doc=await res.json();
  if(merge(doc.state)){localStorage.setItem(KEY,JSON.stringify(S));
   // Đang gõ ghi chú thì không vẽ lại thẻ tuần để khỏi mất chữ đang gõ
   if(document.activeElement&&document.activeElement.closest("#week")){paintTop();paintList();paintRel()}else repaintAll();
   pushMeta()}
  pendingSync=again;SET.lastSync=Date.now();saveSet();
  $("#syncMsg").textContent="Đồng bộ lần cuối: "+new Date(SET.lastSync).toLocaleString("vi-VN");
  paintNet();if(manual)toast("Đã đồng bộ");
 }catch(err){
  const why=err.status===401?"mã riêng không đúng":err.code==="kv_write_failed"?"hôm nay Cloudflare đã hết lượt lưu miễn phí, mai (sau 7 giờ sáng) app tự đồng bộ tiếp":err instanceof TypeError?"máy chủ (Worker) không trả lời":err.message;
  paintNet("Chưa đồng bộ được");$("#syncMsg").textContent="Lỗi đồng bộ: "+why+". Dữ liệu vẫn an toàn trên máy, app sẽ thử lại.";}
 syncing=false;
 if(again)scheduleSync();
}
let again=false;
window.addEventListener("online",()=>{paintNet();sync()});
window.addEventListener("offline",()=>paintNet());
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"){sync();checkReminder()}});
setInterval(()=>{if(document.visibilityState==="visible")sync()},5*60*1000);

/* ---------- Service worker, nhắc học ---------- */
let swReg=null;
async function regBgSync(){try{if(swReg&&swReg.sync)await swReg.sync.register("rrl-sync")}catch(e){}}
function pushMeta(){
 const msg={type:"meta",remOn:SET.remOn,remTime:SET.remTime,studied:!!S.days[today()],day:today(),lastNotified:SET.lastNotified,cur:S.cur,title:W[S.cur][2]};
 navigator.serviceWorker?.controller?.postMessage(msg);
}
async function notify(){
 const w=W[S.cur],body=`Tuần ${w[1]}: ${w[2]}. Còn ${w[3].length-wDone(w)} việc, mở app để học tiếp.`;
 try{if(swReg)await swReg.showNotification("Đến giờ học Revit",{body,icon:"logo-192.png",badge:"logo-192.png",tag:"rrl-daily"});
  else new Notification("Đến giờ học Revit",{body})}catch(e){}
 SET.lastNotified=today();saveSet();pushMeta();
}
function checkReminder(){
 if(!SET.remOn||!("Notification" in window)||Notification.permission!=="granted")return;
 const [hh,mm]=(SET.remTime||"20:00").split(":").map(Number),now=new Date();
 if(now.getHours()*60+now.getMinutes()>=hh*60+mm&&!S.days[today()]&&SET.lastNotified!==today())notify();
}
setInterval(checkReminder,60*1000);
function paintRem(){
 $("#remTime").value=SET.remTime;
 const p="Notification" in window?Notification.permission:"unsupported";
 $("#remMsg").textContent=p==="unsupported"?"Trình duyệt này không hỗ trợ thông báo; dùng lịch nhắc .ics."
  :SET.remOn?(p==="granted"?`Đang bật, nhắc lúc ${SET.remTime} mỗi ngày nếu chưa học.`:"Đã chặn thông báo. Mở quyền thông báo cho trang này trong trình duyệt.")
  :"Đang tắt.";
}
$("#remOn").addEventListener("click",async()=>{
 SET.remTime=$("#remTime").value||"20:00";
 if(!("Notification" in window)){paintRem();return}
 const p=await Notification.requestPermission();
 SET.remOn=p==="granted";saveSet();pushMeta();paintRem();
 if(SET.remOn){toast("Đã bật nhắc học lúc "+SET.remTime);
  try{if(swReg&&"periodicSync" in swReg){const st=await navigator.permissions.query({name:"periodic-background-sync"});if(st.state==="granted")await swReg.periodicSync.register("rrl-reminder",{minInterval:60*60*1000})}}catch(e){}}
});
$("#remOff").addEventListener("click",async()=>{SET.remOn=false;saveSet();pushMeta();paintRem();try{await swReg?.periodicSync?.unregister("rrl-reminder")}catch(e){}});
$("#remTime").addEventListener("change",()=>{SET.remTime=$("#remTime").value||"20:00";saveSet();pushMeta();paintRem()});
$("#remIcs").addEventListener("click",()=>{
 const [hh,mm]=($("#remTime").value||"20:00").split(":"),d=today().replace(/-/g,""),stamp=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d+/,"");
 const ics=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Revit Residence Lab//VI","BEGIN:VEVENT","UID:rrl-daily-"+d+"@revit-residence-lab","DTSTAMP:"+stamp,
  `DTSTART:${d}T${hh}${mm}00`,"DURATION:PT45M","RRULE:FREQ=DAILY","SUMMARY:Học Revit · Revit Residence Lab","DESCRIPTION:Mở Revit Residence Lab\\, học tiếp tuần đang dở và tích việc đã làm.",
  "BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:Đến giờ học Revit","TRIGGER:PT0M","END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n");
 dl(new Blob([ics],{type:"text/calendar"}),"nhac-hoc-revit.ics");
});

/* ---------- Cài đặt AI, đồng bộ, sao lưu ---------- */
function dl(blob,name){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
$("#apiBase").value=apiBase();$("#token").value=SET.token;$("#model").value=SET.model;
if(SET.lastSync)$("#syncMsg").textContent="Đồng bộ lần cuối: "+new Date(SET.lastSync).toLocaleString("vi-VN");
$("#model").addEventListener("change",()=>{SET.model=$("#model").value;saveSet()});
/* Kiểm tra địa chỉ Worker và mã riêng; trả về bảng mã BEP (hoặc null nếu Worker chưa có). */
async function verify(u,tok){
 let h;
 try{h=await (await fetch(u+"/health",{cache:"no-store"})).json()}
 catch(err){throw new Error(navigator.onLine?"Không kết nối được máy chủ. Kiểm tra địa chỉ đã gõ đúng chưa. Nếu đúng rồi, xem bước 13 trong hướng dẫn.":"Đang offline. Lần nhập mã đầu tiên cần có mạng.")}
 const miss=[!h.ai&&"khóa Claude (bước 8)",!h.token&&"mã riêng APP_TOKEN (bước 8)",!h.kv&&"kho lưu KV (bước 9)"].filter(Boolean);
 if(miss.length)throw new Error("Máy chủ chạy nhưng chưa cài xong: thiếu "+miss.join(", ")+" trong hướng dẫn.");
 const res=await fetch(u+"/bep",{cache:"no-store",headers:{authorization:"Bearer "+tok}});
 if(res.status===401)throw new Error("Mã riêng không đúng. Kiểm tra đã dán đủ cả chuỗi, không thừa dấu cách.");
 if(res.status===404)return null;                       // Worker chưa có bảng mã trong KV
 if(!res.ok)throw new Error("Lỗi máy chủ: HTTP "+res.status);
 return await res.json();
}
function setBep(b){BEP=b&&Array.isArray(b.groups)?b:null;try{BEP?localStorage.setItem(BKEY,JSON.stringify(BEP)):localStorage.removeItem(BKEY)}catch(e){}paintCodes()}
async function loadBep(){if(!connected()||!navigator.onLine)return;try{const r=await api("/bep");setBep(await r.json())}catch(err){if(err.status===401)lockApp("Mã riêng trên máy này không còn đúng. Nhập lại mã mới.");if(err.status===404)setBep(null)}}

$("#saveConn").addEventListener("click",async()=>{
 const u=$("#apiBase").value.trim().replace(/\/+$/,""),tok=$("#token").value.trim(),m=$("#connMsg");
 if(!/^https:\/\//i.test(u)&&!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(u)){m.textContent="Địa chỉ phải bắt đầu bằng https://";return}
 SET.model=$("#model").value;saveSet();
 m.textContent="Đang kiểm tra…";
 try{const b=await verify(u,tok);SET.apiBase=u;SET.token=tok;saveSet();setBep(b);
  m.textContent=b?"Kết nối tốt. Gia sư AI, đồng bộ và bảng mã BEP đã sẵn sàng.":"Kết nối tốt, nhưng Worker chưa có bảng mã BEP (khóa \"bep\" trong KV).";sync(true)}
 catch(err){m.textContent=err.message}
});
$("#forget").addEventListener("click",()=>{if(confirm("Xóa mã riêng khỏi máy này? Tiến độ vẫn giữ trên máy; bảng mã BEP sẽ bị xóa khỏi máy cho tới khi nhập lại mã."))lockApp("Đã xóa mã khỏi máy này. Nhập lại để mở app.",true)});

/* ---------- Màn hình nhập mã riêng ---------- */
function lockApp(msg,forget){
 if(forget){SET.token="";saveSet();setBep(null)}
 const cfg=(window.RRL_CONFIG&&window.RRL_CONFIG.api)||"";
 $("#gateApi").value=apiBase();$("#gateApiWrap").hidden=!!cfg;$("#gateApi").required=!cfg;
 $("#gateToken").value="";$("#gateMsg").textContent=msg||"";
 $("#gate").hidden=false;document.body.classList.add("locked");
 document.querySelectorAll("body > :not(#gate)").forEach(el=>el.inert=true);
 setTimeout(()=>($("#gateApiWrap").hidden||$("#gateApi").value?$("#gateToken"):$("#gateApi")).focus(),50);
}
function unlockApp(){
 $("#gate").hidden=true;document.body.classList.remove("locked");
 document.querySelectorAll("body > :not(#gate)").forEach(el=>el.inert=false);
}
$("#gateForm").addEventListener("submit",async e=>{
 e.preventDefault();
 const u=($("#gateApiWrap").hidden?apiBase():$("#gateApi").value.trim()).replace(/\/+$/,""),tok=$("#gateToken").value.trim(),m=$("#gateMsg"),btn=$("#gateGo");
 if(!/^https:\/\//i.test(u)&&!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(u)){m.textContent="Địa chỉ Worker phải bắt đầu bằng https://";return}
 if(tok.length<32){m.textContent="Mã này ngắn quá. Hãy dán lại cả chuỗi mã riêng.";return}
 btn.disabled=true;m.textContent="Đang kiểm tra mã…";
 try{const b=await verify(u,tok);SET.apiBase=u;SET.token=tok;saveSet();setBep(b);
  $("#apiBase").value=u;$("#token").value=tok;unlockApp();toast("Đã mở app. Máy này sẽ nhớ mã.");sync()}
 catch(err){m.textContent=err.message}
 btn.disabled=false;
});

$("#syncNow").addEventListener("click",()=>sync(true));
$("#exp").addEventListener("click",()=>dl(new Blob([JSON.stringify({app:"revit-residence-lab",exported:new Date().toISOString(),state:S},null,1)],{type:"application/json"}),"revit-residence-lab-"+today()+".json"));
$("#impFile").addEventListener("change",async e=>{
 const f=e.target.files[0];if(!f)return;
 try{const j=JSON.parse(await f.text());if(merge(j.state||j)){persist();repaintAll();toast("Đã nhập và gộp tiến độ")}else toast("File không có gì mới hơn dữ liệu trên máy")}
 catch(err){toast("File không đúng định dạng")}
 e.target.value="";
});
$("#wipe").addEventListener("click",()=>{if(confirm("Xóa toàn bộ tiến độ, ghi chú và checklist trên máy này? Không hoàn tác được (trừ khi bạn đã xuất file hoặc bật đồng bộ).")){S=blank();localStorage.setItem(KEY,JSON.stringify(S));repaintAll();toast("Đã xóa tiến độ trên máy này")}});

/* ---------- Cài app ---------- */
let deferred=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;$("#instBtn").hidden=false});
$("#instBtn").addEventListener("click",async()=>{if(!deferred)return;deferred.prompt();await deferred.userChoice.catch(()=>{});deferred=null;$("#instBtn").hidden=true});
window.addEventListener("appinstalled",()=>{$("#instBtn").hidden=true;toast("Đã cài Revit Residence Lab")});

/* ---------- Khởi động ---------- */
if(!(S.cur>=0&&S.cur<W.length))S.cur=0;
applyTheme();repaintAll();paintCodes();paintGloss();paintLaw();route();paintRem();paintNet();
if(connected())unlockApp();else lockApp();
/* Nút "Bỏ qua, tới bài học" cho người dùng bàn phím */
$("#skipBtn").addEventListener("click",()=>{if(location.hash!=="#lo-trinh")location.hash="#lo-trinh";
 setTimeout(()=>{const w=$("#week");w.setAttribute("tabindex","-1");w.focus();w.scrollIntoView({block:"start"})},60)});
if("serviceWorker" in navigator&&location.protocol!=="file:"){
 navigator.serviceWorker.register("sw.js").then(r=>{swReg=r;return navigator.serviceWorker.ready}).then(r=>{swReg=r;pushMeta();checkReminder()}).catch(()=>{});
 navigator.serviceWorker.addEventListener("message",e=>{if(e.data?.type==="sync")sync()});
}
if(connected()){sync();loadBep()}
})();
