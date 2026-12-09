/* Điều hướng theo hash, tương thích đường dẫn cũ.
   Mới: #hom-nay (mặc định), #lo-trinh (bản đồ), #tra-cuu/{tu-dien|ma-bep|phap-ly}, #phat-hanh, #cai-dat.
   Cũ: #tu-dien, #tra-ma, #phap-ly, #src-N1..N9 chuyển vào Tra cứu; mọi hash lạ về Hôm nay. */
export const VIEWS={"hom-nay":"Hôm nay","lo-trinh":"Lộ trình","tra-cuu":"Tra cứu","phat-hanh":"Phát hành","cai-dat":"Cài đặt"};
export const LOOKUP_TABS=["tu-dien","ma-bep","phap-ly"];
const LEGACY={"tu-dien":"tu-dien","tra-ma":"ma-bep","phap-ly":"phap-ly"};

export function resolve(raw=location.hash){
 let h=raw.replace(/^#\/?/,"");try{h=decodeURIComponent(h)}catch(e){}
 const [a,b]=h.split("/");
 if(Object.hasOwn(VIEWS,a)&&a!=="tra-cuu")return {view:a,canon:"#"+a};
 if(a==="tra-cuu"){const sub=LOOKUP_TABS.includes(b)?b:null;return {view:"tra-cuu",sub,canon:sub?"#tra-cuu/"+sub:"#tra-cuu"}}
 if(Object.hasOwn(LEGACY,a))return {view:"tra-cuu",sub:LEGACY[a],canon:"#tra-cuu/"+LEGACY[a]};
 if(/^src-N[1-9]\d?$/.test(a))return {view:"tra-cuu",sub:"phap-ly",src:a.slice(4),canon:"#tra-cuu/phap-ly"};
 return {view:"hom-nay",canon:"#hom-nay"};
}
export function startRouter(handler){
 const run=initial=>{
  const r=resolve();
  // Hash cũ hoặc lạ: viết lại thành hash chuẩn mà không thêm mục lịch sử
  if(location.hash&&location.hash!==r.canon)history.replaceState(history.state,"",r.canon);
  handler(r,initial);
 };
 window.addEventListener("hashchange",()=>run(false));
 run(true);
}
export const navigate=h=>{if(location.hash===h)window.dispatchEvent(new HashChangeEvent("hashchange"));else location.hash=h};
