/* Bộ đếm dùng Gia sư AI theo tháng dương lịch. Lưu riêng ở khóa rrl-usage, không nằm trong file tiến độ.
   Mỗi lần đọc lại từ localStorage nên nhiều thẻ trình duyệt không ghi đè nhau. */
import {today} from "./util.js";
import {SET} from "./state.js";

export const UKEY="rrl-usage";
/* GIÁ ƯỚC TÍNH, USD cho 1 triệu token [vào, ra], theo bảng giá Anthropic ngày 03/11/2026.
   Chỉ để ước lượng chi phí trong app, không phải hóa đơn (không tính giảm giá cache; Haiku đắt hơn khi câu hỏi trên 100 nghìn token).
   Kiểm tra lại giá thật ở anthropic.com/pricing và sửa bảng này khi giá hoặc model đổi. */
export const PRICE={"claude-sonnet-5-5":[2,10],"claude-opus-5-5":[4,20],"claude-haiku-5-5":[0.1,0.5]};

const num=x=>Number.isFinite(+x)&&+x>0?+x:0;
const month=()=>today().slice(0,7);
export function readUse(){
 let u=null;try{u=JSON.parse(localStorage.getItem(UKEY)||"null")}catch(e){}
 const m=month();
 return u&&typeof u==="object"&&u.m===m?{m,n:num(u.n),in:num(u.in),out:num(u.out),usd:num(u.usd)}:{m,n:0,in:0,out:0,usd:0};
}
const write=u=>{try{localStorage.setItem(UKEY,JSON.stringify(u))}catch(e){}};
/* Cộng một lượt hỏi vào tháng hiện tại; chi phí tính theo giá của model đã dùng */
export function addUse(model,tin,tout){
 const u=readUse(),p=PRICE[model]||PRICE["claude-sonnet-5-5"];tin=num(tin);tout=num(tout);
 u.n++;u.in+=tin;u.out+=tout;u.usd+=(tin*p[0]+tout*p[1])/1e6;write(u);
}
export const resetUse=()=>{try{localStorage.removeItem(UKEY)}catch(e){}};
/* Hạn mức USD mỗi tháng; 0 = không giới hạn */
export const limitUsd=()=>num(SET.limitUsd);
export const overLimit=()=>{const l=limitUsd();return l>0&&readUse().usd>=l};
export const fmtUsd=v=>v<=0?"0 USD":(v<1?v.toFixed(3):v.toFixed(2)).replace(".",",")+" USD";
