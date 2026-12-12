/* Service worker: chạy offline và nhắc học hằng ngày. Mọi đường dẫn là tương đối (app chạy dưới /<tên-repo>/ trên GitHub Pages). */
const VER="rrl-v21";
const SHELL=["./","index.html","css/tokens.css","css/base.css","css/layout.css","css/components.css","css/screens.css","gloss.js","data.js","guide.js","js/bep.js","js/browser.js","js/install.js","js/learn.js","js/law.js","js/lookup.js","js/main.js","js/map.js","js/net.js","js/release.js","js/reminder.js","js/ribbon.js","js/review.js","js/router.js","js/search.js","js/settings.js","js/state.js","js/terms.js","js/today.js","js/tutor.js","js/ui-shell.js","js/usage.js","js/util.js","manifest.json","logo.svg","logo-180.png","logo-192.png","logo-512.png","logo-512-maskable.png","logo-wordmark.png"];
const META="rrl-meta",META_URL=new URL("__rrl_meta__",self.registration.scope).href,FONTS="rrl-fonts",IMG="rrl-img",IMG_MAX=60;   // META, FONTS và IMG giữ qua mọi lần nâng cấp
/* Chỉ đúng hai máy chủ phông của Google được lưu cache (khớp nguyên tên, không khớp đuôi) */
const FONT_HOSTS=new Set(["fonts.googleapis.com","fonts.gstatic.com"]);
/* Phản hồi đã qua chuyển hướng (máy chủ tĩnh đổi /index.html thành /) không dùng được cho điều hướng: dựng lại bản sạch */
const clean=async res=>res.redirected?new Response(await res.blob(),{status:res.status,statusText:res.statusText,headers:res.headers}):res;

self.addEventListener("install",e=>{e.waitUntil(caches.open(VER).then(async c=>{
 // Lưu từng tệp (bỏ cờ redirected); "./" và "index.html" đều có bản trang chính để dùng khi offline
 await Promise.all(SHELL.map(async u=>{const res=await fetch(u,{cache:"reload"});if(!res.ok)throw new Error("precache "+u+" "+res.status);await c.put(u,await clean(res))}));
}).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VER&&k!==META&&k!==FONTS&&k!==IMG&&k.startsWith("rrl-")).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});

self.addEventListener("fetch",e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=="GET")return;
 if(u.origin!==location.origin&&!(u.protocol==="https:"&&FONT_HOSTS.has(u.hostname)))return;   // API Claude và nơi khác: luôn đi mạng, không đụng tới
 if(u.origin===location.origin&&u.pathname.toLowerCase().endsWith("/bep-codes.json"))return;   // bảng mã nội bộ: không bao giờ vào cache dùng chung
 if(u.origin===location.origin){
  // Chỉ lưu phản hồi thật của app, không lưu trang chuyển hướng hay trang lỗi.
  const good=res=>res&&res.ok&&!res.redirected&&res.type==="basic";
  const isHome=u.pathname.endsWith("/index.html")||u.pathname===new URL("./",self.registration.scope).pathname;
  if(r.mode==="navigate"){
   // Mở trang: ưu tiên mạng. Đường dẫn không có thật (ví dụ /abc.json) trả đúng 404 của máy chủ,
   // không thay bằng trang app. Chỉ khi mất mạng mới dùng trang chính đã lưu.
   e.respondWith(caches.open(VER).then(async c=>{
    try{
     const res=await Promise.race([fetch(r),new Promise((_,rej)=>setTimeout(()=>rej(new Error("timeout")),4000))]);
     if(isHome&&good(res))c.put("./",res.clone());
     return res;
    }catch(err){return (isHome&&(await c.match("./")||await c.match("index.html")))||new Response("Đang offline.",{status:503,headers:{"content-type":"text/plain; charset=utf-8"}})}
   }));
   return;
  }
  // Ảnh Hướng dẫn (img/): không precache; lưu khi người dùng xem, tối đa IMG_MAX ảnh, bỏ ảnh cũ nhất.
  // Có bản lưu thì trả ngay và tải lại nền (ảnh thay cùng tên vẫn tới người dùng ở lần xem sau).
  if(u.pathname.startsWith(new URL("img/",self.registration.scope).pathname)){
   e.respondWith(caches.open(IMG).then(async c=>{
    const hit=await c.match(r.url);
    const net=fetch(r).then(async res=>{
     if(good(res)){
      try{
       await c.put(r.url,res.clone());
       const ks=await c.keys();   // keys() theo thứ tự thêm vào: xóa từ đầu
       await Promise.all(ks.slice(0,Math.max(0,ks.length-IMG_MAX)).map(k=>c.delete(k)));
      }catch(err){/* hết dung lượng: vẫn trả ảnh đã tải */}
     }
     return res;
    }).catch(()=>null);
    e.waitUntil(net);
    return hit||(await net)||Response.error();
   }));
   return;
  }
  // Tệp tĩnh: trả bản đã lưu ngay, cập nhật nền
  e.respondWith(caches.open(VER).then(async c=>{
   const hit=await c.match(r,{ignoreSearch:true});
   const net=fetch(r,{cache:"no-cache"}).then(res=>{if(good(res))c.put(r,res.clone());return res}).catch(()=>null);
   e.waitUntil(net);   // để cập nhật nền chạy xong dù trang đã được trả lời từ bản lưu
   return hit||(await net)||new Response("Offline",{status:503});
  }));
  return;
 }
 if(FONT_HOSTS.has(u.hostname)){
  // Phông chữ: lưu lần đầu, dùng lại khi offline
  e.respondWith(caches.open(FONTS).then(async c=>{
   const hit=await c.match(r);if(hit)return hit;
   try{const res=await fetch(r);if(res.ok||res.type==="opaque")c.put(r,res.clone());return res}catch(err){return new Response("",{status:503})}
  }));
 }
});

/* Thông tin nhắc học do trang gửi sang (SW không đọc được localStorage) */
async function readMeta(){try{const c=await caches.open(META),r=await c.match(META_URL);return r?await r.json():{}}catch(e){return{}}}
async function writeMeta(m){const c=await caches.open(META);await c.put(META_URL,new Response(JSON.stringify(m),{headers:{"content-type":"application/json"}}))}
const todayStr=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};

/* Ngày nhắc gần nhất: lấy ngày lớn hơn giữa trang và SW (chuỗi YYYY-MM-DD so sánh được), để không ghi đè lần SW vừa nhắc */
const later=(a,b)=>(a||"")>(b||"")?a:b;
self.addEventListener("message",e=>{if(e.data&&e.data.type==="meta")e.waitUntil((async()=>{
 const old=await readMeta(),m={...e.data};m.lastNotified=later(old.lastNotified,m.lastNotified)||"";await writeMeta(m);
})())});

async function maybeRemind(){
 const m=await readMeta(),d=todayStr();
 if(!m.remOn)return;
 const [hh,mm]=(m.remTime||"20:00").split(":").map(Number),now=new Date();
 if(now.getHours()*60+now.getMinutes()<hh*60+mm)return;
 if((m.day===d&&m.studied)||m.lastNotified===d)return;
 await self.registration.showNotification("Đến giờ học Revit",{body:m.title?`Học tiếp tuần ${m.cur}: ${m.title}.`:"Mở app để học tiếp.",icon:"logo-192.png",badge:"logo-192.png",tag:"rrl-daily"});
 m.lastNotified=d;await writeMeta(m);
}
self.addEventListener("periodicsync",e=>{if(e.tag==="rrl-reminder")e.waitUntil(maybeRemind())});

self.addEventListener("notificationclick",e=>{
 e.notification.close();
 e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{
  for(const c of cs){if("focus" in c)return c.focus()}
  return self.clients.openWindow("./#hom-nay");
 }));
});
