/* Tra cứu > Bài học: tìm trong 28 tuần (tên tuần, việc, bài tập NP01, đầu ra), thuật ngữ và pháp lý.
   Không phân biệt dấu (đ = d), nhiều từ thì phải có đủ các từ. Mọi chữ đều qua esc trước khi tô <mark>. */
import {esc,norm} from "./util.js";
import {W,GL,LAW,FACTS,SRC} from "./state.js";

/* Bản bỏ dấu kèm bảng vị trí: ký tự thứ k của bản bỏ dấu nằm ở m[k] trong chữ gốc */
function fold(s){
 s=String(s);let n="";const m=[];let i=0;
 for(const ch of s){const f=norm(ch);for(let k=0;k<f.length;k++){n+=f[k];m.push(i)}i+=ch.length}
 m.push(i);return {s,n,m};
}
let IDX=null;
function index(){
 if(IDX)return IDX;
 const F=(k,t)=>({k,f:fold(t)});
 IDX={
  weeks:W.map(w=>({w:w[1],title:fold(w[2]),fields:[...w[3].map(t=>F("Việc",t)),F("Bài tập NP01",w[4]),F("Đầu ra",w[5])]})),
  gloss:GL.items.map((g,i)=>({i,title:fold(g[0]),fields:[F("Tiếng Việt",g[1]),F("Giải thích",g[2]),...(g[4]||[]).map(a=>F("Còn viết",a))]})),
  law:[...FACTS.map(f=>({href:"#tra-cuu/phap-ly",lq:1,title:fold(f[0]),fields:[F("Ý chính",f[1]),F("Căn cứ",f[2])]})),
   ...LAW.map(r=>({href:"#tra-cuu/phap-ly",lq:1,title:fold(r[0]),fields:[F("Nội dung",r[1]),F("Bắt buộc?",r[2]),F("Căn cứ",r[3])]})),
   ...SRC.map(r=>({href:"#src-"+r[0],title:fold(r[0]+" · "+r[1]),fields:[F("Nội dung đã lấy",r[4]),F("Dùng ở",r[5])]}))],
 };
 return IDX;
}
const has=(f,terms)=>terms.some(t=>f.n.includes(t));
const all=(it,terms)=>{const n=it.title.n+" "+it.fields.map(x=>x.f.n).join(" ");return terms.every(t=>n.includes(t))};
/* Tô các từ khớp; win>0: chỉ lấy một đoạn khoảng win ký tự quanh chỗ khớp đầu tiên */
function hl(f,terms,win=0){
 if(win&&f.s.length>win){
  let p=f.n.length;for(const t of terms){const i=f.n.indexOf(t);if(i>=0&&i<p)p=i}
  let a=Math.max(0,Math.min(f.m[p]-40,f.s.length-win));const sp=f.s.indexOf(" ",a);
  if(a>0&&sp>=0&&sp<Math.min(a+20,f.m[p]))a=sp+1;   // bắt đầu đoạn trích ở đầu một từ
  const b=Math.min(f.s.length,a+win);
  return (a>0?"…":"")+hl(fold(f.s.slice(a,b)),terms)+(b<f.s.length?"…":"");
 }
 const R=[];
 for(const t of terms){let i=f.n.indexOf(t);while(i>=0&&t){
  const e=i+t.length;let k=e;while(k<f.m.length-1&&f.m[k]===f.m[e-1])k++;
  R.push([f.m[i],f.m[k]>f.m[e-1]?f.m[k]:f.s.length]);i=f.n.indexOf(t,e)}}
 if(!R.length)return esc(f.s);
 R.sort((x,y)=>x[0]-y[0]);
 let out="",at=0;
 for(const [a,b] of R){if(b<=at)continue;const s=Math.max(a,at);out+=esc(f.s.slice(at,s))+"<mark>"+esc(f.s.slice(s,b))+"</mark>";at=b}
 return out+esc(f.s.slice(at));
}
const EX=["tường","khung tên","sheet","giấy phép","cao do"];

/* Trả về HTML kết quả cho ô tìm (chuỗi gốc người dùng gõ) */
export function searchHtml(raw){
 raw=raw.trim();
 const terms=norm(raw).split(/\s+/).filter(Boolean);
 if(!terms.length)return `<p class="hint">Gõ vào ô tìm phía trên, có dấu hay không dấu đều được. Ví dụ:</p><div class="s-ex">${EX.map(x=>`<button type="button" class="chip" data-ex="${esc(x)}">${esc(x)}</button>`).join("")}</div>`;
 const I=index();
 const wk=I.weeks.filter(it=>all(it,terms)),gl=I.gloss.filter(it=>all(it,terms)),lw=I.law.filter(it=>all(it,terms));
 const total=wk.length+gl.length+lw.length;
 const fl=(it,max,win)=>it.fields.filter(x=>has(x.f,terms)).slice(0,max).map(x=>`<span class="s-f"><span class="s-k">${esc(x.k)}:</span> ${hl(x.f,terms,win)}</span>`).join("");
 const sec=(id,h,list,item)=>list.length?`<section class="s-sec" aria-labelledby="${id}"><h2 id="${id}">${h} <span class="s-n">(${list.length})</span></h2><ul class="s-list">${list.map(item).join("")}</ul></section>`:"";
 return `<p class="hint" id="sCount" role="status">${total?`${total} kết quả cho “${esc(raw)}”`:""}</p>`
  +(total?"":`<p class="empty">Không thấy “${esc(raw)}” trong bài học, thuật ngữ và pháp lý. Thử từ khác, hoặc hỏi gia sư.</p>`)
  +sec("sH-w","Bài học",wk,it=>`<li><a class="s-hit" href="#hom-nay/${it.w}"><span class="s-t">Tuần ${it.w}: ${hl(it.title,terms)}</span>${fl(it,3,160)}</a></li>`)
  +sec("sH-g","Thuật ngữ",gl,it=>`<li><a class="s-hit" href="#tra-cuu/tu-dien" data-g="${it.i}"><span class="s-t">${hl(it.title,terms)}</span>${fl(it,2,160)}</a></li>`)
  +sec("sH-l","Pháp lý",lw,it=>`<li><a class="s-hit" href="${esc(it.href)}"${it.lq?" data-lq=\"1\"":""}><span class="s-t">${hl(it.title,terms)}</span>${fl(it,2,160)}</a></li>`);
}
