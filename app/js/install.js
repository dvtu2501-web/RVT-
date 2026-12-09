/* Cài app vào máy (beforeinstallprompt). Nút nằm ở Cài đặt; thẻ gợi ý đóng được nằm ở đầu Hôm nay. */
import {emit,toast} from "./util.js";

let deferred=null,dismissed=false;
export const canInstall=()=>!!deferred;
export const installOffered=()=>!!deferred&&!dismissed;
export function dismissInstall(){dismissed=true;emit("install")}
export async function promptInstall(){
 if(!deferred)return;
 deferred.prompt();await deferred.userChoice.catch(()=>{});
 deferred=null;emit("install");
}
export function initInstall(){
 window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;emit("install")});
 window.addEventListener("appinstalled",()=>{deferred=null;emit("install");toast("Đã cài Revit Residence Lab")});
}
