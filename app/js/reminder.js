/* Nhắc học hằng ngày: thông báo, báo thông tin sang service worker, lịch .ics */
import {S,SET,W,wDone,saveSet} from "./state.js";
import {today,on,toast,download} from "./util.js";
import {swReg} from "./net.js";

export function pushMeta(){
 const msg={type:"meta",remOn:SET.remOn,remTime:SET.remTime,studied:!!S.days[today()],day:today(),lastNotified:SET.lastNotified,cur:S.cur,title:W[S.cur][2]};
 navigator.serviceWorker?.controller?.postMessage(msg);
}
async function notify(){
 SET.lastNotified=today();saveSet();   // đánh dấu trước, để hai lần kiểm tra sát nhau không nhắc đôi
 const w=W[S.cur],body=`Tuần ${w[1]}: ${w[2]}. Còn ${w[3].length-wDone(w)} việc, mở app để học tiếp.`;
 try{if(swReg)await swReg.showNotification("Đến giờ học Revit",{body,icon:"logo-192.png",badge:"logo-192.png",tag:"rrl-daily"});
  else new Notification("Đến giờ học Revit",{body})}catch(e){}
 pushMeta();
}
/* SW có thể vừa nhắc (khi app đóng) và ghi lastNotified vào bộ nhớ riêng: lấy ngày lớn hơn của hai phía */
async function adoptSwNotified(){
 try{if(!swReg)return;const r=await (await caches.open("rrl-meta")).match(new URL("__rrl_meta__",swReg.scope).href),m=r&&await r.json();
  if(m&&typeof m.lastNotified==="string"&&m.lastNotified>(SET.lastNotified||"")){SET.lastNotified=m.lastNotified;saveSet()}}catch(e){}
}
export async function checkReminder(){
 await adoptSwNotified();
 if(!SET.remOn||!("Notification" in window)||Notification.permission!=="granted")return;
 const [hh,mm]=(SET.remTime||"20:00").split(":").map(Number),now=new Date();
 if(now.getHours()*60+now.getMinutes()>=hh*60+mm&&!S.days[today()]&&SET.lastNotified!==today())notify();
}
/* Câu trạng thái dưới công tắc nhắc học */
let asked=false;   // đã thử bật mà chưa được cho phép
export function remStatus(){
 const p="Notification" in window?Notification.permission:"unsupported";
 return p==="unsupported"?"Trình duyệt này không hỗ trợ thông báo; dùng lịch nhắc .ics."
  :SET.remOn?(p==="granted"?`Đang bật, nhắc lúc ${SET.remTime} mỗi ngày nếu chưa học.`:"Trình duyệt đang chặn thông báo. Bật lại ở biểu tượng ổ khóa cạnh địa chỉ trang.")
  :(p==="denied"||asked)?(p==="denied"?"Trình duyệt chưa cho phép thông báo nên nhắc học chưa bật. Bật lại ở biểu tượng ổ khóa cạnh địa chỉ trang, rồi bật công tắc lần nữa.":"Trình duyệt chưa cho phép thông báo nên nhắc học chưa bật. Bật công tắc lại và chọn Cho phép khi trình duyệt hỏi; hoặc dùng lịch nhắc .ics.")
  :"Đang tắt.";
}
export async function enableReminder(time){
 SET.remTime=time||"20:00";
 if(!("Notification" in window)){saveSet();return}
 const p=await Notification.requestPermission();
 SET.remOn=p==="granted";asked=!SET.remOn;saveSet();pushMeta();
 if(SET.remOn){toast("Đã bật nhắc học lúc "+SET.remTime);
  try{if(swReg&&"periodicSync" in swReg){const st=await navigator.permissions.query({name:"periodic-background-sync"});if(st.state==="granted")await swReg.periodicSync.register("rrl-reminder",{minInterval:60*60*1000})}}catch(e){}}
}
export async function disableReminder(){
 SET.remOn=false;saveSet();pushMeta();
 try{await swReg?.periodicSync?.unregister("rrl-reminder")}catch(e){}
}
export function setRemTime(t){SET.remTime=t||"20:00";saveSet();pushMeta()}
export function downloadIcs(time){
 const [hh,mm]=(time||"20:00").split(":"),d=today().replace(/-/g,""),stamp=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d+/,"");
 const ics=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Revit Residence Lab//VI","BEGIN:VEVENT","UID:rrl-daily-"+d+"@revit-residence-lab","DTSTAMP:"+stamp,
  `DTSTART:${d}T${hh}${mm}00`,"DURATION:PT45M","RRULE:FREQ=DAILY","SUMMARY:Học Revit · Revit Residence Lab","DESCRIPTION:Mở Revit Residence Lab\\, học tiếp tuần đang dở và tích việc đã làm.",
  "BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:Đến giờ học Revit","TRIGGER:PT0M","END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n");
 download(new Blob([ics],{type:"text/calendar"}),"nhac-hoc-revit.ics");
}
export function initReminder(){
 on("persist",pushMeta);on("meta",pushMeta);on("visible",checkReminder);
 setInterval(checkReminder,60*1000);
}
