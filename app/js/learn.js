/* Ôn tập ngắt quãng (Leitner) và thống kê 7 ngày. Chỉ tính toán, không vẽ.
   Hộp 1-5 hỏi lại sau 1, 3, 7, 14, 30 ngày. Trả lời đúng: lên một hộp. Sai: về hộp 1 (hỏi lại ngày mai).
   Câu mới làm lần đầu: sai vào hộp 1, đúng vào hộp 2. */
import {today,dayKey} from "./util.js";
import {S,W,setVal,cleanQ} from "./state.js";

export const INT=[1,3,7,14,30];
const parse=d=>{const [y,m,dd]=d.split("-").map(Number);return new Date(y,m-1,dd)};
export const addDays=(d,n)=>{const x=parse(d);x.setDate(x.getDate()+n);return dayKey(x)};
/* Ngày dạng 12/12 cho câu chữ */
export const fmtDay=d=>{const [,m,dd]=d.split("-");return +dd+"/"+ +m};

/* Mã câu = tuần + băm FNV-1a của câu hỏi và lựa chọn: cùng một câu làm lại thì cập nhật đúng mục cũ */
function hash(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)}return (h>>>0).toString(36)}
export const qid=(week,x)=>week+"-"+hash(x.q+"\u0001"+x.o.join("\u0001"));

/* Ghi một lần trả lời (từ trắc nghiệm của gia sư hoặc từ màn Ôn tập). x: {q,o,a,why}; c: chỉ số đã chọn;
   id: mã mục có sẵn (màn Ôn tập), bỏ trống thì tính từ nội dung. Trả về {id,e} hoặc null. */
export function recordAnswer(x,week,c,id){
 if(!(Number.isInteger(week)&&week>=0&&week<W.length))return null;
 const base=cleanQ({...x,c,b:1,h:[],at:Date.now()});if(!base)return null;
 id=id||qid(week,base);const old=Object.hasOwn(S.quiz,id)?S.quiz[id]:null,d=today(),ok=c===base.a;
 const b=ok?Math.min(5,(old?old.b:1)+1):1;
 const e=cleanQ({...base,c,ok,b,due:addDays(d,INT[b-1]),h:[...(old?old.h:[]),[d,ok?1:0]],at:old&&old.at?old.at:base.at});
 if(!e)return null;
 setVal("q:"+id,e);
 return {id,e};
}
export const quizN=()=>Object.keys(S.quiz).length;
/* Các câu đến hạn hôm nay (hoặc quá hạn): hạn sớm nhất trước, rồi hộp thấp trước */
export function dueList(){
 const d=today();
 return Object.keys(S.quiz).filter(id=>S.quiz[id].due<=d)
  .sort((x,y)=>{const a=S.quiz[x],b=S.quiz[y];return a.due<b.due?-1:a.due>b.due?1:a.b-b.b||(x<y?-1:1)});
}
export const dueCount=()=>dueList().length;
/* Ngày đến hạn gần nhất trong tương lai (khi hôm nay không còn câu nào) */
export function nextDue(){let m="";for(const id in S.quiz){const d=S.quiz[id].due;if(!m||d<m)m=d}return m}

/* Thống kê 7 ngày gần nhất (hôm nay và 6 ngày trước) */
export function stats7(){
 const t=today(),from=addDays(t,-6),start=parse(from).getTime();
 const days=[];for(let i=6;i>=0;i--)days.push(!!S.days[addDays(t,-i)]);
 let tasks7=0;
 for(const k of Object.keys(S.t))if(k.startsWith("d:")&&S.done[k.slice(2)]===true&&S.t[k]>=start)tasks7++;
 let qn=0,qok=0;
 for(const id in S.quiz)for(const [d,ok] of S.quiz[id].h)if(d>=from&&d<=t){qn++;qok+=ok}
 return {tasks7,days,days7:days.filter(Boolean).length,qn,qok,due:dueCount()};
}
