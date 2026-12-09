/* Tiện ích dùng chung: DOM, định dạng, sự kiện nội bộ, toast, hộp thoại xác nhận */
export const $=(s,r=document)=>r.querySelector(s);
export const $$=(s,r=document)=>[...r.querySelectorAll(s)];
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0");
export const dayKey=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
export const today=()=>dayKey(new Date());
/* Bỏ dấu tiếng Việt để tìm không dấu */
export const norm=s=>String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/đ/g,"d");
/* Thanh tiến độ: HTML chỉ ghi data-pct, độ rộng đặt qua CSSOM (CSP không cho thuộc tính style trong innerHTML) */
export const fillBars=root=>root.querySelectorAll("i[data-pct]").forEach(i=>{i.style.width=(+i.dataset.pct||0)+"%"});
export const icon=(n,cls="")=>`<svg class="ic ${cls}" aria-hidden="true" focusable="false"><use href="#i-${n}"/></svg>`;

/* Bus sự kiện rất nhỏ để các module không import vòng tròn nhau.
   persist: vừa lưu cục bộ. progress: tiến độ hoặc tuần đổi. reload: dữ liệu bị thay (nhập file, xóa).
   meta: cần báo lại cho service worker. bep: bảng mã BEP đổi. install: trạng thái cài app đổi. */
const L={};
export const on=(e,f)=>{(L[e]??=[]).push(f)};
export const emit=(e,d)=>(L[e]||[]).forEach(f=>f(d));

export function toast(m){
 const t=$("#toast");t.textContent=m;t.classList.add("on");
 clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove("on"),2600);
}
export function download(blob,name){
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;
 document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);
}

/* Hộp thoại xác nhận trong app, thay confirm().
   actions: [{label,value,kind?,keep?,run?}]. keep=true: chạy run() mà không đóng. focus: chỉ số nút nhận tiêu điểm. */
export function confirmBox({title,body,actions,focus=0}){
 const d=$("#dlg");$("#dlgTitle").textContent=title;$("#dlgBody").textContent=body;
 const box=$("#dlgActions");box.textContent="";
 return new Promise(res=>{
  let result=null;
  actions.forEach(a=>{
   const b=document.createElement("button");b.type="button";b.className="btn"+(a.kind?" btn-"+a.kind:"");b.textContent=a.label;
   b.addEventListener("click",()=>{if(a.run)a.run();if(a.keep)return;result=a.value;d.close()});
   box.append(b);
  });
  d.addEventListener("close",()=>res(result),{once:true});
  d.showModal();box.children[focus].focus();
 });
}
