/* Màn nhập mã riêng (#gate): nền đỏ đậm như mở cuốn hồ sơ */
import {$,$$,on,emit,toast} from "./util.js";
import {SET,saveSet} from "./state.js";
import {apiBase,verify,setBep,sync,connected,okUrl} from "./sync.js";
import {reflect} from "./ui-shell.js";

const cfgApi=()=>(window.RRL_CONFIG&&window.RRL_CONFIG.api)||"";
const setInert=v=>$$("body > :not(#gate)").forEach(el=>{el.inert=v});

export function lockApp(msg,forget){
 if(forget){SET.token="";saveSet();setBep(null)}
 const cfg=cfgApi();
 $("#gateApi").value=apiBase();$("#gateApiWrap").hidden=!!cfg;$("#gateApiWrap").open=!cfg&&!apiBase();
 $("#gateToken").value="";$("#gateToken").type="password";$("#gateShow").textContent="Hiện mã";$("#gateShow").setAttribute("aria-pressed","false");
 $("#gateMsg").textContent=msg||"";
 $("#gate").hidden=false;document.body.classList.add("locked");setInert(true);
 setTimeout(()=>$("#gateToken").focus(),50);
}
export function unlockApp(){
 $("#gate").hidden=true;document.body.classList.remove("locked");
 // Bỏ khóa của màn nhập mã, rồi để ui-shell tự tính lại phần nào cần inert (ngăn phụ đóng, nền khi tờ gia sư mở)
 setInert(false);reflect();
}

export function initGate(){
 on("lock",m=>lockApp(m));
 $("#gateShow").addEventListener("click",e=>{
  const t=$("#gateToken"),show=t.type==="password";t.type=show?"text":"password";
  e.currentTarget.textContent=show?"Ẩn mã":"Hiện mã";e.currentTarget.setAttribute("aria-pressed",String(show));
 });
 $("#gateForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const m=$("#gateMsg"),btn=$("#gateGo"),tokEl=$("#gateToken");
  const u=(cfgApi()?apiBase():$("#gateApi").value.trim()).replace(/\/+$/,""),tok=tokEl.value.trim();
  const err=(t,el)=>{m.textContent=t;(el||tokEl).focus()};
  if(!u){$("#gateApiWrap").open=true;return err("Cần địa chỉ máy chủ. Nhập vào ô địa chỉ bên dưới.",$("#gateApi"))}
  if(!okUrl(u)){$("#gateApiWrap").open=true;return err("Địa chỉ máy chủ phải bắt đầu bằng https://",$("#gateApi"))}
  if(tok.length<32)return err("Mã này ngắn quá. Hãy dán lại cả chuỗi mã (48 ký tự).");
  btn.disabled=true;btn.textContent="Đang kiểm tra…";$("#gateForm").setAttribute("aria-busy","true");m.textContent="";
  try{
   const b=await verify(u,tok);SET.apiBase=u;SET.token=tok;saveSet();setBep(b);
   emit("conn");unlockApp();toast("Đã mở app. Máy này sẽ nhớ mã.");sync();
  }catch(ex){err(ex.message)}
  btn.disabled=false;btn.textContent="Mở app";$("#gateForm").removeAttribute("aria-busy");
 });
 if(connected())unlockApp();else lockApp();
}
