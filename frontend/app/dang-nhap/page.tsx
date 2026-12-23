"use client";
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../components/auth-provider';
export default function LoginPage() {
  const {login,loading,sessionError,user} = useAuth();
  const router = useRouter();
  const [name,setName] = useState('');
  const [password,setPassword] = useState('');
  const [visible,setVisible] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  async function submit(event:FormEvent) {
    event.preventDefault();if(busy||loading)return;
    setBusy(true);setError('');
    try{await login(name.trim(),password);setPassword('');router.replace('/');}catch(e){setError(e instanceof Error?e.message:'Không thể đăng nhập.');}finally{setBusy(false);}
  }
  return <main className="login-screen"><section className="login-story"><div className="login-brand"><span className="brand-mark">GD</span><span>Quản lý giảng dạy</span></div><div><p className="eyebrow">KHÔNG GIAN LÀM VIỆC CHUNG</p><h1>Kết nối việc dạy,<br/>việc học và quản lý.</h1><p>Truy cập hệ thống bằng tài khoản do nhà trường cấp.</p></div><small>Dịch vụ giảng dạy và hoạt động tại trường học</small></section><section className="login-form-wrap"><form className="login-form" onSubmit={submit}><p className="eyebrow">CHÀO MỪNG TRỞ LẠI</p><h2>Đăng nhập hệ thống</h2><p className="muted">Sử dụng tên đăng nhập và mật khẩu của bạn.</p>{sessionError&&<p role="alert" className="notice error">{sessionError}</p>}{error&&<p role="alert" className="notice error">{error}</p>}<label htmlFor="username"><span>Tên đăng nhập</span><input id="username" autoComplete="username" required maxLength={50} value={name} onChange={e=>setName(e.target.value)} disabled={busy||loading||Boolean(user)} placeholder="Nhập tên đăng nhập"/></label><label htmlFor="password"><span>Mật khẩu</span><div className="password-field"><input id="password" type={visible?'text':'password'} autoComplete="current-password" required maxLength={72} value={password} onChange={e=>setPassword(e.target.value)} disabled={busy||loading||Boolean(user)} placeholder="Nhập mật khẩu"/><button type="button" onClick={()=>setVisible(v=>!v)} aria-label={visible?'Ẩn mật khẩu':'Hiện mật khẩu'} aria-pressed={visible}>{visible?'Ẩn':'Hiện'}</button></div></label><button type="submit" className="button primary login-submit" disabled={busy||loading||Boolean(user)}>{loading?'Đang kiểm tra phiên...':busy?'Đang đăng nhập...':user?'Đang chuyển trang...':'Đăng nhập'}</button><p className="login-help">Nếu quên mật khẩu hoặc tài khoản bị khóa, hãy liên hệ quản trị viên.</p></form></section></main>;
}
