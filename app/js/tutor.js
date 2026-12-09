/* Gia sư AI: hỏi đáp (truyền luồng) và bộ 3 câu trắc nghiệm. Gọi thẳng API Claude từ trình duyệt bằng khóa của người dùng. */
import {$,$$,esc,on,icon} from "./util.js";
import {S,SET,W,STAGES} from "./state.js";
import {isNetErr} from "./net.js";
import {bepContext,hasBep} from "./bep.js";
import {openPanel} from "./ui-shell.js";

let busy=false;
/* Ngữ cảnh gửi cho gia sư: giữ nguyên nội dung */
const ctx=()=>{const w=W[S.cur];return `Bạn là gia sư Revit 2027 cho kiến trúc sư Việt Nam đang tự học để triển khai hồ sơ thiết kế bản vẽ thi công nhà ở riêng lẻ (dự án mẫu: nhà phố 4 tầng 5×20 m, mã NP01).
Học viên là người mới, chưa biết Revit, đã quen vẽ AutoCAD. Khi trả lời:
- Giải thích bằng lời thường, câu ngắn, tránh thuật ngữ chưa giải thích.
- So sánh với cách làm trong AutoCAD khi có thể (ví dụ Family giống block động, Link giống Xref, Sheet giống layout).
- Mỗi thuật ngữ hoặc tên lệnh tiếng Anh viết kèm nghĩa tiếng Việt trong ngoặc ở lần đầu nhắc tới, ví dụ "Level (cao độ tầng)".
Quy ước đặt tên theo BEP Archivina: bảng mã đầy đủ (nếu có) được ghép vào phía trên câu hỏi; số bản vẽ AC (phương án), ACD (thi công), phiên bản P01 nội bộ, C01 phát hành. Căn cứ pháp lý: Luật Xây dựng 135/2025/QH15, NĐ 217/2026/NĐ-CP, NĐ 207/2026/NĐ-CP.
Học viên đang ở tuần ${w[1]} (giai đoạn ${STAGES[w[0]][0]}: ${STAGES[w[0]][1]}): ${w[2]}.
Việc cần học: ${w[3].join("; ")}.
Bài tập NP01: ${w[4]}
Đầu ra: ${w[5]}
Ghi chú của học viên: ${(S.notes[w[1]]||"(chưa có)").slice(0,1500)}`};

const API="https://api.anthropic.com/v1/messages";
const MODELS=["claude-sonnet-5-5","claude-opus-5-5","claude-haiku-5-5"];
const MAX_PROMPT=8000,MAX_TOKENS=2000;
const keyOk=k=>/^[\x21-\x7e]+$/.test(k);   // chỉ ký tự in được, nếu không trình duyệt không gửi được header
const TIMEOUT=30000;
const fail=(code,message,status)=>Object.assign(new Error(message||code),{code,status});

/* Gọi thẳng Claude bằng khóa của người dùng. Khóa chỉ nằm trong header, không ghi log, URL hay cache. */
async function callClaude(prompt,{stream=false,onText,maxTokens=1500}={}){
 const key=(SET.apiKey||"").trim();
 if(!key)throw fail("no_key");
 if(!keyOk(key))throw fail("bad_key");
 if(prompt.length>MAX_PROMPT)throw fail("prompt_too_long");
 if(!navigator.onLine)throw fail("offline");
 const model=MODELS.includes(SET.model)?SET.model:MODELS[0];
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),stream?TIMEOUT:60000);
 let res;
 try{
  res=await fetch(API,{method:"POST",signal:ctl.signal,cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",
   headers:{"x-api-key":key,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true","content-type":"application/json"},
   body:JSON.stringify({model,max_tokens:Math.min(Math.max(+maxTokens||1500,64),MAX_TOKENS),stream,messages:[{role:"user",content:bepContext()+prompt}]})});
 }catch(e){clearTimeout(timer);throw isNetErr(e)?fail("network"):e}
 if(stream)clearTimeout(timer);   // luồng: hạn chót chỉ tới khi có phản hồi đầu
 try{
  if(!res.ok){
   let message="";try{message=(await res.json()).error?.message||""}catch(e){}
   const code=res.status===401||res.status===403?"key_invalid":/credit|billing|balance/i.test(message)?"no_credit":res.status===429?"busy":res.status>=500?"overloaded":"upstream";
   throw fail(code,message,res.status);
  }
  if(!stream){const j=await res.json();return (j.content||[]).filter(c=>c.type==="text").map(c=>c.text).join("")}
  const rd=res.body.getReader(),dec=new TextDecoder();let buf="",out="";
  for(;;){const {done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});
   let i;while((i=buf.indexOf("\n"))>=0){const line=buf.slice(0,i).trim();buf=buf.slice(i+1);
    if(!line.startsWith("data:"))continue;let ev;try{ev=JSON.parse(line.slice(5))}catch(e){continue}
    if(ev.type==="content_block_delta"&&ev.delta?.type==="text_delta"){out+=ev.delta.text;onText&&onText(out)}
    if(ev.type==="error")throw fail(ev.error?.type==="overloaded_error"?"overloaded":"upstream",ev.error?.message)}}
  return out;
 }catch(e){throw isNetErr(e)&&!e.code?fail("network"):e}
 finally{clearTimeout(timer)}
}
const errMsg=err=>{
 const c=err&&err.code;
 return c==="no_key"?"Chưa có khóa API. Dán khóa ở Cài đặt, mục Gia sư AI."
 :c==="bad_key"?"Khóa API có ký tự lạ (có thể thừa khoảng trắng hoặc dán nhầm). Dán lại khóa ở Cài đặt."
 :c==="offline"||!navigator.onLine?"Không có mạng. Gia sư cần mạng; tiến độ vẫn lưu bình thường."
 :c==="key_invalid"?"Khóa API sai, đã bị xóa hoặc không có quyền. Kiểm tra lại khóa ở Cài đặt, hoặc tạo khóa mới ở console.anthropic.com."
 :c==="no_credit"?"Tài khoản Claude đã hết tiền. Nạp thêm ở console.anthropic.com, mục Billing, rồi hỏi lại."
 :c==="busy"?"Claude đang bận hoặc bạn hỏi dồn dập. Đợi một chút rồi hỏi lại."
 :c==="overloaded"?"Máy chủ Claude đang quá tải. Thử lại sau ít phút."
 :c==="prompt_too_long"?"Câu hỏi hoặc ghi chú tuần này quá dài. Rút ngắn rồi hỏi lại."
 :c==="network"?"Không kết nối được tới Claude. Kiểm tra mạng rồi thử lại; tiến độ vẫn lưu trên máy."
 :"Chưa hỏi được gia sư lúc này"+(err&&err.message?": "+err.message:".");
};

const needKey=box=>{box.innerHTML=`<div class="ans ans-note">${icon("warn","ic-sm")}<span>Gia sư cần khóa API của bạn. <a href="#cai-dat">Dán khóa API ở Cài đặt</a>, mục Gia sư AI (tạo khóa ở console.anthropic.com).</span></div>`};
const setBusy=b=>{busy=b;$("#askBtn").disabled=b;$("#quizBtn").disabled=b;$("#askBtn").textContent=b?"Đang hỏi…":"Hỏi"};

async function ask(){
 const q=$("#ask").value.trim(),box=$("#ansBox");if(!q||busy)return;
 $("#quizBox").textContent="";
 if(!(SET.apiKey||"").trim())return needKey(box);
 setBusy(true);box.setAttribute("aria-busy","true");
 box.innerHTML='<div class="ans">Gia sư đang trả lời…</div>';const a=box.firstChild;
 const prompt=ctx()+"\n\nCâu hỏi của học viên: "+q+"\n\nTrả lời bằng tiếng Việt, ngắn gọn, cụ thể theo thao tác Revit 2027 (đường dẫn menu, tên lệnh tiếng Anh). Gắn với bài tập NP01 khi phù hợp. Nếu không chắc chi tiết của Revit 2027 hoặc văn bản pháp lý, nói rõ. Tối đa khoảng 8 câu. Nếu là thao tác, viết thành các bước đánh số 1, 2, 3. Không dùng ký hiệu #, *, **.";
 try{
  const t=await callClaude(prompt,{stream:true,onText:t=>{a.textContent=t;a.scrollIntoView({block:"nearest"})}});if(!t)a.textContent="(Không có câu trả lời)";
 }catch(err){a.classList.add("ans-err");a.textContent=errMsg(err)}
 box.removeAttribute("aria-busy");setBusy(false);
}
function parseQuiz(v){
 if(typeof v==="string"){const i=v.indexOf("["),j=v.lastIndexOf("]");
  try{v=i>=0&&j>i?JSON.parse(v.slice(i,j+1)):[]}catch(e){v=[]}}   // JSON hỏng: coi như không có câu nào, không hiện lỗi kỹ thuật
 return (Array.isArray(v)?v:[]).filter(x=>x&&x.q&&Array.isArray(x.o)&&x.o.length>=2&&x.a!=null&&x.a!==""&&Number.isInteger(+x.a)&&+x.a>=0&&+x.a<x.o.length).slice(0,3);
}
async function quiz(){
 const box=$("#quizBox");if(busy)return;
 $("#ansBox").textContent="";
 if(!(SET.apiKey||"").trim())return needKey(box);
 setBusy(true);box.innerHTML='<p class="hint" role="status">Đang soạn câu hỏi…</p>';
 const prompt=ctx()+"\n\nSoạn đúng 3 câu hỏi trắc nghiệm tiếng Việt kiểm tra bài tuần này, bám vào việc cần học và bài tập NP01. Mỗi câu 4 lựa chọn, đúng một đáp án, đáp án đúng đặt ở vị trí ngẫu nhiên. Chỉ trả về JSON, không kèm chữ nào khác: [{\"q\":\"câu hỏi\",\"o\":[\"A\",\"B\",\"C\",\"D\"],\"a\":0,\"why\":\"giải thích ngắn\"}]";
 try{
  const qs=parseQuiz(await callClaude(prompt,{maxTokens:1200}));
  box.innerHTML=qs.map((x,i)=>`<div class="q" data-a="${+x.a}"><p class="q-t"><b>${i+1}. ${esc(x.q)}</b></p><div class="opts">${x.o.map((o,j)=>`<button type="button" class="opt" data-j="${j}">${String.fromCharCode(65+j)}. ${esc(o)}</button>`).join("")}</div><p class="why" hidden>${esc(x.why||"")}</p></div>`).join("")+(qs.length?'<p class="score" id="score" role="status" hidden></p>':'<p class="hint">Chưa soạn được câu hỏi, thử lại.</p>');
 }catch(err){box.innerHTML=`<p class="hint ans-err">${esc(errMsg(err))}</p>`}
 setBusy(false);
}
function pick(o){
 const q=o.closest(".q");if(q.dataset.done)return;q.dataset.done=1;const a=+q.dataset.a,ok=+o.dataset.j===a;q.dataset.ok=ok?1:0;
 $$(".opt",q).forEach(b=>{b.disabled=true;if(+b.dataset.j===a){b.classList.add("ok");b.insertAdjacentHTML("beforeend",`<span class="opt-flag">${icon("check","ic-sm")} Đáp án đúng</span>`)}});
 if(!ok){o.classList.add("no");o.insertAdjacentHTML("beforeend",`<span class="opt-flag">Bạn chọn, chưa đúng</span>`)}
 $(".why",q).hidden=false;
 const all=$$("#quizBox .q"),done=all.filter(x=>x.dataset.done);
 if(done.length===all.length){const s=$("#score"),n=done.filter(x=>x.dataset.ok==="1").length;s.hidden=false;s.textContent=`Đúng ${n}/${all.length}`+(n===all.length?". Đủ để qua tuần.":". Đọc lại phần giải thích rồi thử bộ câu mới.")}
}

/* Mở ngăn Gia sư với câu hỏi điền sẵn (không tự gửi) */
export function askAbout(text,from){
 $("#ask").value=text;openPanel("tutor",{from});
 requestAnimationFrame(()=>{const t=$("#ask");t.setSelectionRange(t.value.length,t.value.length)});
}
const paintHint=()=>{$("#tutorHint").textContent=`Hỏi theo bài tuần ${W[S.cur][1]}. Gia sư biết bạn đang học gì và bài tập NP01`+(hasBep()?", cùng bảng mã BEP đang nạp trên máy.":".")};
export function initTutor(){
 paintHint();on("progress",paintHint);on("reload",paintHint);on("bep",paintHint);
 $("#askForm").addEventListener("submit",e=>{e.preventDefault();ask()});
 $("#ask").addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();ask()}});
 $("#quizBtn").addEventListener("click",quiz);
 $("#quizBox").addEventListener("click",e=>{const o=e.target.closest(".opt");if(o)pick(o)});
}
