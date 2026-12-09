/* Gia sư AI: hỏi đáp (truyền luồng) và bộ 3 câu trắc nghiệm. Gọi máy chủ qua POST /ai như cũ. */
import {$,$$,esc,on,icon} from "./util.js";
import {S,SET,W,STAGES} from "./state.js";
import {api,connected,isNetErr} from "./sync.js";
import {openPanel} from "./ui-shell.js";

let busy=false;
/* Ngữ cảnh gửi cho gia sư: giữ nguyên nội dung */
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

async function callClaude(prompt,{stream=false,onText,maxTokens=1500}={}){
 const res=await api("/ai",{method:"POST",stream,body:JSON.stringify({prompt,model:SET.model||"claude-sonnet-5-5",max_tokens:maxTokens,stream})});
 if(!stream)return (await res.json()).text||"";
 const rd=res.body.getReader(),dec=new TextDecoder();let buf="",out="";
 for(;;){const {done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});
  let i;while((i=buf.indexOf("\n"))>=0){const line=buf.slice(0,i).trim();buf=buf.slice(i+1);
   if(!line.startsWith("data:"))continue;let ev;try{ev=JSON.parse(line.slice(5))}catch(e){continue}
   if(ev.type==="content_block_delta"&&ev.delta?.type==="text_delta"){out+=ev.delta.text;onText&&onText(out)}
   if(ev.type==="error")throw new Error(ev.error?.message||"Lỗi luồng")}}
 return out;
}
const errMsg=err=>!navigator.onLine?"Không có mạng. Gia sư cần mạng; tiến độ vẫn lưu bình thường."
 :err&&err.status===401?"Mã riêng không đúng. Kiểm tra lại trong Cài đặt."
 :err&&err.code==="daily_limit"?err.message+". Mai hỏi tiếp, hoặc nhờ người cài đặt tăng giới hạn mỗi ngày."
 :err&&err.code==="minute_limit"?"Bạn đang hỏi nhanh quá. Đợi khoảng 1 phút rồi hỏi lại."
 :err&&err.code==="ai_no_credit"?"Khóa API Claude đã hết tiền. Nạp thêm ở console.anthropic.com › Billing rồi hỏi lại."
 :err&&err.code==="ai_key_invalid"?"Khóa API Claude sai hoặc đã bị xóa. Tạo khóa mới ở console.anthropic.com rồi sửa lại trên máy chủ (secret ANTHROPIC_API_KEY)."
 :err&&(err.code==="ai_busy"||err.status===429)?"Claude đang bận. Đợi một chút rồi hỏi lại."
 :err&&err.code==="ai_overloaded"?"Máy chủ Claude đang quá tải. Thử lại sau ít phút."
 :err&&err.code==="prompt_too_long"?"Câu hỏi hoặc ghi chú tuần này quá dài. Rút ngắn rồi hỏi lại."
 :err&&err.code==="ai_not_configured"?"Máy chủ chưa có khóa Claude (secret ANTHROPIC_API_KEY)."
 :isNetErr(err)?"Máy chủ không trả lời. Tiến độ vẫn lưu trên máy. Thử lại sau ít phút; nếu vẫn lỗi, mở địa chỉ máy chủ thêm /health để kiểm tra."
 :"Chưa hỏi được gia sư lúc này"+(err&&err.message?": "+err.message:".");

const needConn=box=>{box.innerHTML=`<div class="ans ans-note">${icon("warn","ic-sm")}<span>Gia sư cần mã riêng. Vào <a href="#cai-dat">Cài đặt, mục Kết nối máy chủ</a> để nhập.</span></div>`};
const setBusy=b=>{busy=b;$("#askBtn").disabled=b;$("#quizBtn").disabled=b;$("#askBtn").textContent=b?"Đang hỏi…":"Hỏi"};

async function ask(){
 const q=$("#ask").value.trim(),box=$("#ansBox");if(!q||busy)return;
 $("#quizBox").textContent="";
 if(!connected())return needConn(box);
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
 if(!connected())return needConn(box);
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
const paintHint=()=>{$("#tutorHint").textContent=`Hỏi theo bài tuần ${W[S.cur][1]}. Gia sư biết bạn đang học gì, bài tập NP01 và quy ước mã BEP.`};
export function initTutor(){
 paintHint();on("progress",paintHint);on("reload",paintHint);
 $("#askForm").addEventListener("submit",e=>{e.preventDefault();ask()});
 $("#ask").addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();ask()}});
 $("#quizBtn").addEventListener("click",quiz);
 $("#quizBox").addEventListener("click",e=>{const o=e.target.closest(".opt");if(o)pick(o)});
}
