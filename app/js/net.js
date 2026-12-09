/* Trạng thái mạng (chip trên thanh trên) và đăng ký service worker.
   Tiến độ luôn lưu trên máy; chip chỉ hiện khi mất mạng. */
import {$,emit} from "./util.js";

export let swReg=null;
/* Lỗi do mạng hoặc quá hạn (không phải máy chủ báo lỗi) */
export const isNetErr=e=>e instanceof TypeError||(e&&(e.name==="TimeoutError"||e.name==="AbortError"));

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
 try{swReg=await navigator.serviceWorker.register("sw.js");swReg=await navigator.serviceWorker.ready}catch(e){}
}
