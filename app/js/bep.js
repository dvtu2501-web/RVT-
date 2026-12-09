/* Tra cứu > Mã BEP. Bảng mã chỉ có sau khi nhập mã riêng (tải từ máy chủ), lưu trong rrl-bep để dùng offline. */
import {$,esc,norm,on,icon} from "./util.js";
import {bepBox} from "./state.js";
import {connected,bep,loadBep} from "./sync.js";

/* Tìm không dấu: q đã qua norm(). Giữ bảng vị trí để tô đúng đoạn trong chuỗi gốc có dấu. */
const hl=(text,q)=>{const s=esc(text);if(!q)return s;
 let n="";const map=[];
 for(let i=0;i<text.length;i++)for(const ch of norm(text[i])){n+=ch;map.push(i)}
 const k=n.indexOf(q);if(k<0)return s;
 const a=map[k],b=map[k+q.length-1]+1;
 return esc(text.slice(0,a))+"<mark>"+esc(text.slice(a,b))+"</mark>"+esc(text.slice(b))};
const note=(cls,ic,html)=>`<div class="banner ${cls}">${icon(ic)}<div>${html}</div></div>`;
const skeleton=()=>`<div class="skel" aria-hidden="true">${"<i></i>".repeat(6)}</div><p class="sr-only">Đang tải bảng mã…</p>`;

export function paintBep(q=""){
 const box=$("#codes"),shown=q.trim();q=norm(shown);
 box.removeAttribute("aria-busy");
 const B=bepBox.data;
 $("#bepSrc").textContent=(B&&B.source)||"BEP Archivina";
 if(B){
  const cards=B.groups.map(g=>{
   const gm=q&&norm(g[0]).includes(q);
   const rows=g[1].filter(r=>!q||gm||norm(r[0]+" "+r[1]).includes(q));
   if(!rows.length)return"";
   return `<section class="card bep-card"><h3>${hl(g[0],q)}</h3><div class="scroll" tabindex="0" role="region" aria-label="Bảng mã ${esc(g[0])}"><table><tbody>${rows.map(r=>`<tr><td><code>${hl(r[0],q)}</code></td><td>${hl(r[1],q)}</td></tr>`).join("")}</tbody></table></div><p class="hint">Ví dụ: <span class="code">${esc(g[2])}</span></p></section>`}).join("");
  box.innerHTML=(bep.fresh?"":`<p class="hint saved-note">${icon("check","ic-sm")} Bản đã lưu trên máy</p>`)+(cards||`<p class="empty">Không có mã nào khớp “${esc(shown)}”. Thử gõ ít chữ hơn.</p>`);
  return;
 }
 if(!connected())box.innerHTML=note("neutral","info",`<p>Bảng mã BEP chỉ tải được khi app đã kết nối với máy chủ riêng của bạn.</p><div class="row"><a class="btn btn-sm" href="#cai-dat">Mở Cài đặt</a></div>`);
 else if(bep.state==="loading"||(bep.state==="idle"&&navigator.onLine)){box.setAttribute("aria-busy","true");box.innerHTML=skeleton()}
 else if(!navigator.onLine)box.innerHTML=note("warn","warn",`<p>Không có mạng. Kết nối mạng một lần để tải bảng mã; sau đó dùng được khi offline.</p>`);
 else if(bep.state==="error")box.innerHTML=note("danger","warn",`<p>Chưa tải được bảng mã: ${esc(bep.msg||"có lỗi")}.</p><div class="row"><button type="button" class="btn btn-sm" data-act="bep-retry">Thử lại</button></div>`);
 else box.innerHTML=note("neutral","info",`<p>Máy chủ chưa có bảng mã BEP. Báo người cài đặt nạp bảng mã lên máy chủ.</p>`);
}
export function initBep(getQ){
 on("bep",()=>paintBep(getQ()));
 $("#codes").addEventListener("click",e=>{if(e.target.closest("[data-act=bep-retry]"))loadBep()});
}
