"use client";
import {useEffect,useRef,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {requestApi} from '../lib/http';
import {useAuth} from './auth-provider';
type Source={name:string;label:string;path:string;count:number;limited:boolean};
type Message={id:number;role:'user'|'model';text:string;sources?:Source[];checkedAt?:string};
type Reply={answer:string;sources:Source[];checkedAt:string};
const suggestions:Record<string,string[]>={SINHVIEN:['Lịch học tuần này của tôi?','Điểm các lớp đã khóa của tôi?','Có hoạt động nào sắp diễn ra?'],GIANGVIEN:['Lịch dạy tuần này của tôi?','Có hội thảo nào sắp diễn ra?','Tôi điểm danh lớp ở đâu?'],CANBO:['Các lớp đang mở đăng ký còn chỗ?','Có hoạt động nào sắp diễn ra?','Tôi xếp lịch cho lớp ở đâu?']};
export default function Chatbot(){
 const {user}=useAuth();const [open,setOpen]=useState(false),[text,setText]=useState(''),[messages,setMessages]=useState<Message[]>([]),[available,setAvailable]=useState<boolean|null>(null),[statusError,setStatusError]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const input=useRef<HTMLTextAreaElement>(null),end=useRef<HTMLDivElement>(null),active=useRef<AbortController|null>(null),version=useRef(0),sequence=useRef(0);
 useEffect(()=>{if(!open)return;const c=new AbortController();requestApi<{available:boolean}>('/api/v1/chatbot',{signal:c.signal}).then(v=>{if(!c.signal.aborted){setAvailable(v.available);setStatusError('');}}).catch(e=>{if(!c.signal.aborted){setStatusError(e.message);setAvailable(null);}});input.current?.focus();return()=>c.abort();},[open]);
 useEffect(()=>{if(open)end.current?.scrollIntoView({block:'nearest',behavior:'smooth'});},[messages,busy,open]);
 useEffect(()=>{if(open&&available&&!busy)input.current?.focus();},[open,available,busy]);
 useEffect(()=>()=>{active.current?.abort();},[]);
 if(!user||!['CANBO','GIANGVIEN','SINHVIEN'].includes(user.vaiTro))return null;
 function stop(){version.current++;active.current?.abort();active.current=null;setBusy(false);setError('Đã dừng câu trả lời.');}
 async function send(question:string){
  question=question.trim();if(!question||question.length>1000||busy||!available)return;
  const id=++version.current,c=new AbortController();active.current=c;setBusy(true);setError('');setText('');
  const duplicate=messages.at(-1)?.role==='user'&&messages.at(-1)?.text===question;
  const prior=duplicate?messages.slice(0,-1):messages;
  if(!duplicate)setMessages(v=>[...v,{id:++sequence.current,role:'user',text:question}]);
  try{
   const history=prior.slice(-6).map(m=>({role:m.role,text:m.text.slice(0,1500)}));
   const value=await requestApi<Reply>('/api/v1/chatbot',{method:'POST',signal:c.signal,body:JSON.stringify({message:question,history})});
   if(id===version.current&&!c.signal.aborted)setMessages(v=>[...v,{id:++sequence.current,role:'model',text:value.answer,sources:value.sources,checkedAt:value.checkedAt}]);
  }catch(e){if(id===version.current&&!c.signal.aborted)setError(e instanceof Error?e.message:'Chưa nhận được câu trả lời. Vui lòng thử lại.');}
  finally{if(id===version.current){setBusy(false);active.current=null;}}
 }
 function submit(e:FormEvent){e.preventDefault();void send(text);}
 return <div className="chat-widget">
  {!open?<button className="chat-launcher" onClick={()=>setOpen(true)} aria-expanded="false" aria-controls="school-chat"><span aria-hidden="true">AI</span>Hỏi trợ lý</button>:<section id="school-chat" className="chat-panel" role="dialog" aria-labelledby="chat-title" onKeyDown={e=>{if(e.key==='Escape')setOpen(false);}}>
   <header className="chat-header"><div><h2 id="chat-title">Trợ lý giảng dạy</h2><small>Tra cứu bằng Gemini</small></div><div className="chat-header-actions"><button type="button" disabled={busy||!messages.length} onClick={()=>{setMessages([]);setError('');setText('');}} aria-label="Xóa hội thoại">Làm mới</button><button type="button" onClick={()=>setOpen(false)} aria-label="Đóng trợ lý">Đóng</button></div></header>
   <p className="chat-disclosure">Câu hỏi và dữ liệu được phép tra cứu sẽ gửi tới Gemini (Google). Lịch sử chỉ giữ trong phiên mở trang. Không gửi mật khẩu hoặc thông tin nhạy cảm trong câu hỏi.</p>
   <div className="chat-messages" role="log" aria-live="polite" aria-relevant="additions">
    {!messages.length&&<div className="chat-welcome"><p>Tôi có thể giúp bạn tra cứu lịch, điểm, chuyên cần, lớp còn chỗ và hoạt động theo quyền tài khoản.</p><p className="muted">AI chỉ đọc thông tin. Kiểm tra màn hình nghiệp vụ trước khi quyết định.</p><div className="chat-suggestions">{suggestions[user.vaiTro]?.map(q=><button key={q} disabled={!available||busy} onClick={()=>void send(q)}>{q}</button>)}</div></div>}
    {messages.map(m=><article key={m.id} className={'chat-message '+(m.role==='user'?'from-user':'from-bot')}><strong>{m.role==='user'?'Bạn':'Trợ lý AI'}</strong><p>{m.text}</p>{!!m.sources?.length&&<div className="chat-sources"><span>Nguồn tra cứu:</span>{m.sources.map((s,i)=><Link key={s.name+i} href={s.path}>{s.label} · {s.count} dòng{s.limited?' (đã giới hạn)':''}</Link>)}{m.checkedAt&&<small>Tra cứu lúc {m.checkedAt.replace('T',' ')} (giờ Việt Nam)</small>}</div>}</article>)}
    {busy&&<p className="chat-thinking" role="status">Đang tra cứu và soạn câu trả lời…</p>}<div ref={end}/>
   </div>
   {available===false&&<p className="chat-alert" role="status">Trợ lý AI chưa được bật hoặc cấu hình. Liên hệ người quản lý hệ thống.</p>}
   {statusError&&<p className="chat-alert" role="alert">{statusError} <button onClick={()=>{setOpen(false);}}>Đóng và thử lại</button></p>}
   {error&&<div className="chat-alert" role="alert">{error}{messages.at(-1)?.role==='user'&&!busy&&<button onClick={()=>void send(messages.at(-1)!.text)}>Thử lại câu hỏi</button>}</div>}
   <form className="chat-form" onSubmit={submit}><label className="chat-input-label" htmlFor="chat-question">Câu hỏi</label><textarea id="chat-question" ref={input} value={text} onChange={e=>setText(e.target.value)} maxLength={1000} rows={2} placeholder="Ví dụ: Lịch học tuần này của tôi?" disabled={busy||!available} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send(text);}}}/><div className="chat-compose-actions"><small>{text.length}/1000 · Shift+Enter xuống dòng</small>{busy?<button className="button secondary" type="button" onClick={stop}>Dừng</button>:<button className="button primary" disabled={!available||!text.trim()}>Gửi</button>}</div></form>
  </section>}
 </div>;
}
