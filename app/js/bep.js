/* Bảng mã BEP (tài liệu nội bộ, không nằm trong bản công khai) và tab Tra cứu > Mã BEP.
   Nguồn nạp, theo thứ tự: (a) bep-codes.json cạnh index.html (chỉ có khi chạy cục bộ; 404 là bình thường),
   (b) bản đã lưu trong localStorage rrl-bep, (c) nút nạp từ file .json. Không bao giờ đi vào cache của service worker. */
import {$,esc,norm,on,emit,icon,toast,confirmBox} from "./util.js";
import {bepBox,BKEY} from "./state.js";

/* Bảng mã thật chỉ khoảng 2 KB. Toàn bộ bảng mã được gửi kèm MỖI câu hỏi tới Claude,
   nên file quá lớn vừa tốn tiền khóa API vừa có thể chứa lời dặn lạ cho AI: giới hạn 64 KB. */
const MAX_BYTES=64*1024;

/* Dạng hợp lệ: {source, groups:[[nhóm, [[mã, nghĩa]], ví dụ]]}. Trả về bản đã làm sạch, hoặc null. */
export function validBep(b){
 const ok=b&&typeof b==="object"&&Array.isArray(b.groups)&&b.groups.length>0&&
  b.groups.every(g=>Array.isArray(g)&&typeof g[0]==="string"&&Array.isArray(g[1])&&
   g[1].every(r=>Array.isArray(r)&&typeof r[0]==="string"&&typeof r[1]==="string"));
 if(!ok)return null;
 return {source:typeof b.source==="string"?b.source:"",groups:b.groups.map(g=>[g[0],g[1].map(r=>[r[0],r[1]]),typeof g[2]==="string"?g[2]:""])};
}
/* Ghép bảng mã vào đầu câu hỏi gửi Claude (rỗng nếu máy chưa có bảng mã) */
export function bepContext(){
 const b=validBep(bepBox.data);if(!b)return"";
 const lines=b.groups.map(g=>`- ${g[0]}: ${g[1].map(r=>`${r[0]} = ${r[1]}`).join("; ")}${g[2]?` (ví dụ: ${g[2]})`:""}`);
 return `Bảng mã đặt tên theo BEP (${b.source||"BEP Archivina"}), dùng khi ví dụ tên type, family, keynote, số bản vẽ:\n${lines.join("\n")}\n\n`;
}
export const hasBep=()=>!!bepBox.data;
export const bepCount=()=>bepBox.data?bepBox.data.groups.reduce((a,g)=>a+g[1].length,0):0;

/* Lưu bảng mã (hoặc xóa khi b=null) vào localStorage và báo các màn cập nhật */
export function setBep(b){
 bepBox.data=b;
 try{b?localStorage.setItem(BKEY,JSON.stringify(b)):localStorage.removeItem(BKEY)}catch(e){if(b)toast("Không lưu được bảng mã trên máy này (bộ nhớ đầy?)")}
 emit("bep");
}
/* (a) bep-codes.json cạnh index.html. Lỗi, 404, hoặc nội dung sai: im lặng, giữ bản đã lưu. */
export async function loadBepFile(){
 try{
  const res=await fetch("bep-codes.json",{cache:"no-store",credentials:"omit"});
  if(!res.ok)return;
  const t=await res.text();if(t.length>MAX_BYTES)return;
  const b=validBep(JSON.parse(t));
  if(b)setBep(b);
 }catch(e){}
}
/* (c) nạp từ file người dùng chọn */
export async function importBepFile(file){
 try{
  if(file.size>MAX_BYTES)throw new Error("big");
  const b=validBep(JSON.parse(await file.text()));
  if(!b)throw new Error("format");
  setBep(b);toast("Đã nạp bảng mã BEP: "+b.groups.length+" nhóm");
 }catch(e){toast(e.message==="big"?"File quá lớn để là bảng mã BEP":"File không đúng dạng bảng mã BEP")}
}
export async function clearBep(){
 const ok=await confirmBox({title:"Xóa bảng mã khỏi máy này?",body:"Bảng mã BEP đã lưu trên máy này sẽ bị xóa. File .json của bạn không bị ảnh hưởng, nạp lại bất cứ lúc nào. Nếu có bep-codes.json cạnh index.html (chạy cục bộ), lần mở app sau bảng mã sẽ được nạp lại từ đó.",focus:1,
  actions:[{label:"Xóa bảng mã",value:true,kind:"danger"},{label:"Giữ nguyên",value:false}]});
 if(ok){setBep(null);toast("Đã xóa bảng mã BEP khỏi máy này")}
}

/* ---------- Tab Mã BEP ---------- */
/* Tìm không dấu: q đã qua norm(). Giữ bảng vị trí để tô đúng đoạn trong chuỗi gốc có dấu. */
const hl=(text,q)=>{const s=esc(text);if(!q)return s;
 let n="";const map=[];
 for(let i=0;i<text.length;i++)for(const ch of norm(text[i])){n+=ch;map.push(i)}
 const k=n.indexOf(q);if(k<0)return s;
 const a=map[k],b=map[k+q.length-1]+1;
 return esc(text.slice(0,a))+"<mark>"+esc(text.slice(a,b))+"</mark>"+esc(text.slice(b))};

const emptyHtml=()=>`<div class="banner neutral">${icon("info")}<div>
 <p><b>Chưa có bảng mã BEP trên máy này.</b> Bảng mã là tài liệu nội bộ nên không có sẵn trong app công khai.</p>
 <ol class="steps"><li>Lấy file bảng mã dạng <code>.json</code> (ví dụ <code>bep-codes.json</code>) từ người giữ tài liệu BEP.</li><li>Bấm nút bên dưới và chọn file đó. App kiểm tra rồi lưu trên máy này, lần sau mở lại không cần nạp nữa.</li></ol>
 <div class="row"><button type="button" class="btn btn-pri btn-sm" data-act="bep-pick">Nạp bảng mã BEP từ file .json</button></div>
 <p class="hint">File phải có dạng <code>{"source": "...", "groups": [["Nhóm", [["mã", "nghĩa"]], "ví dụ"]]}</code>.</p>
</div></div>`;

export function paintBep(q=""){
 const box=$("#codes"),shown=q.trim();q=norm(shown);
 const B=bepBox.data;
 $("#bepSrc").textContent=(B&&B.source)||"BEP Archivina";
 if(!B){box.innerHTML=emptyHtml();return}
 const cards=B.groups.map(g=>{
  const gm=q&&norm(g[0]).includes(q);
  const rows=g[1].filter(r=>!q||gm||norm(r[0]+" "+r[1]).includes(q));
  if(!rows.length)return"";
  return `<section class="card bep-card"><h3>${hl(g[0],q)}</h3><div class="scroll" tabindex="0" role="region" aria-label="Bảng mã ${esc(g[0])}"><table><tbody>${rows.map(r=>`<tr><td><code>${hl(r[0],q)}</code></td><td>${hl(r[1],q)}</td></tr>`).join("")}</tbody></table></div>${g[2]?`<p class="hint">Ví dụ: <span class="code">${esc(g[2])}</span></p>`:""}</section>`}).join("");
 box.innerHTML=(cards||`<p class="empty">Không có mã nào khớp “${esc(shown)}”. Thử gõ ít chữ hơn.</p>`)+
  `<div class="row bep-actions"><button type="button" class="btn btn-sm" data-act="bep-pick">Nạp bảng mã khác từ file</button><button type="button" class="btn btn-sm btn-link-danger" data-act="bep-clear">Xóa bảng mã khỏi máy này</button></div>`;
}
export function initBep(getQ){
 bepBox.data=validBep(bepBox.data);   // bản đã lưu từ trước: kiểm tra lại, hỏng thì bỏ
 on("bep",()=>paintBep(getQ()));
 // Nút nạp và xóa dùng chung cho tab Mã BEP và Cài đặt
 document.addEventListener("click",e=>{
  const b=e.target.closest("[data-act^=bep-]");if(!b)return;
  if(b.dataset.act==="bep-pick")$("#bepFile").click();
  else if(b.dataset.act==="bep-clear")clearBep();
 });
 $("#bepFile").addEventListener("change",async e=>{
  const f=e.target.files[0];e.target.value="";
  if(f)await importBepFile(f);
 });
}
