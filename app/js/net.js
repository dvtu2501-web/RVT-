/* Trạng thái mạng (chip trên thanh trên) và đăng ký service worker.
   Tiến độ luôn lưu trên máy; chip chỉ hiện khi mất mạng. */
import {$,emit} from "./util.js";

export let swReg=null;
/* Lỗi do mạng hoặc quá hạn (không phải máy chủ báo lỗi) */
export const isNetErr=e=>e instanceof TypeError||(e&&(e.name==="TimeoutError"||e.name==="AbortError"));

export const isOnline=()=>navigator.onLine;
let lastOnline=true;
export function paintNet(){
 const on=navigator.onLine,n=$("#net"),live=$("#netLive");
 n.hidden=on;
 $(".pill-long",n).textContent="Không có mạng, tiến độ vẫn lưu trên máy";$(".pill-short",n).textContent="Không có mạng";
 if(on!==lastOnline){live.textContent=on?"Đã có mạng trở lại":"Không có mạng, tiến độ vẫn lưu trên máy";lastOnline=on}
}
export function initNet(){
 window.addEventListener("online",paintNet);
 window.addEventListener("offline",paintNet);
 document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")emit("visible")});
 paintNet();
}
export async function registerSW(){
 if(!("serviceWorker" in navigator)||location.protocol==="file:")return;
 /* Có bản mới (SW mới nắm trang): tải lại một lần để HTML, JS, CSS cùng một bản.
    Đang gõ trong ô nhập thì đợi tới khi ẩn trang mới tải lại, để không cắt ngang. Lần cài đầu (chưa có SW) thì không cần. */
 const had=!!navigator.serviceWorker.controller;let reloading=false;
 navigator.serviceWorker.addEventListener("controllerchange",()=>{
  if(!had||reloading)return;reloading=true;
  const a=document.activeElement,typing=a&&(a.tagName==="TEXTAREA"||a.tagName==="INPUT");
  if(!typing)return location.reload();
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")location.reload()});
 });
 try{swReg=await navigator.serviceWorker.register("sw.js");swReg=await navigator.serviceWorker.ready}catch(e){}
}
