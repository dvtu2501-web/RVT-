/* Tra cứu > Pháp lý: 4 ý nhanh, bảng 6 giai đoạn, nguồn N1-N9 (nội dung lấy nguyên từ data.js) */
import {$,esc,norm,icon} from "./util.js";
import {LAW,FACTS,SRC} from "./state.js";

const nlinks=s=>esc(s).replace(/\bN([1-9]\d?)\b/g,(m,d)=>`<a class="nref" href="#src-N${d}">N${d}</a>`);
/* Liên kết nguồn: chỉ nhận http(s), mọi dạng khác (javascript:, data:...) thành "#" */
const safeUrl=u=>/^https?:\/\//i.test(String(u))?String(u):"#";
const warn=t=>/mâu thuẫn|cần kiểm tra|chưa kiểm chứng/i.test(t)?icon("warn","ic-sm ic-warn")+'<span class="sr-only">Chú ý: </span>':"";

export function paintLaw(q=""){
 const raw=q.trim();q=norm(raw);
 const m=a=>!q||norm(a.join(" ")).includes(q);
 const facts=FACTS.filter(m),law=LAW.filter(m),src=SRC.filter(m);
 $("#facts").innerHTML=facts.map(f=>`<article class="card fact"><h3>${esc(f[0])}</h3><p>${warn(f[1])}${esc(f[1])}</p><p class="hint">${nlinks(f[2])}</p></article>`).join("");
 $("#law").innerHTML=law.length?`<thead><tr><th scope="col">Giai đoạn</th><th scope="col">Nội dung</th><th scope="col">Bắt buộc?</th><th scope="col">Căn cứ</th></tr></thead><tbody>${law.map(r=>`<tr><td data-l="Giai đoạn"><b>${esc(r[0])}</b></td><td data-l="Nội dung">${warn(r[1])}${esc(r[1])}</td><td data-l="Bắt buộc?">${esc(r[2])}</td><td data-l="Căn cứ">${nlinks(r[3])}</td></tr>`).join("")}</tbody>`:"";
 $("#lawWrap").hidden=!law.length;
 $("#src").innerHTML=src.length?`<thead><tr><th scope="col">Mã</th><th scope="col">Nguồn</th><th scope="col">Nội dung đã lấy</th><th scope="col">Mức độ đọc</th></tr></thead><tbody>${src.map(r=>`<tr id="src-${esc(r[0])}"><td data-l="Mã"><span class="code">${esc(r[0])}</span></td><td data-l="Nguồn"><a href="${esc(safeUrl(r[2]))}" target="_blank" rel="noopener noreferrer">${esc(r[1])}</a><p class="hint">Dùng ở: ${esc(r[5])}</p></td><td data-l="Nội dung đã lấy">${warn(r[4])}${esc(r[4])}</td><td data-l="Mức độ đọc">${esc(r[3])}</td></tr>`).join("")}</tbody>`:"";
 $("#srcBox").hidden=!src.length;
 if(q&&src.length)$("#srcBox").open=true;
 $("#lawEmpty").hidden=!!(facts.length||law.length||src.length);
 if(!$("#lawEmpty").hidden)$("#lawEmpty").textContent=`Không có điều luật hoặc nguồn nào khớp “${raw}”.`;
}
/* Cuộn tới một nguồn N1-N9 và tô nền 2,5 giây */
export function showSource(n){
 const box=$("#srcBox");box.hidden=false;box.open=true;
 const row=$("#src-"+n);if(!row)return;
 $("#src tr.flash")?.classList.remove("flash");
 row.classList.add("flash");row.scrollIntoView({block:"center",behavior:"smooth"});
 setTimeout(()=>row.classList.remove("flash"),2500);
}
