"use client";
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, roleNames } from './auth-provider';
import { requestApi } from '../lib/http';
export default function ProfilePage(){
  const {user,refresh} = useAuth();const router=useRouter();
  const [oldPassword,setOldPassword]=useState('');const [newPassword,setNewPassword]=useState('');const [confirm,setConfirm]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  if(!user)return null;
  async function submit(event:FormEvent){
    event.preventDefault();setError('');
    if(newPassword!==confirm){setError('Hai lần nhập mật khẩu mới không khớp.');return;}
    if(new TextEncoder().encode(newPassword).length>72){setError('Mật khẩu mới không được vượt 72 byte UTF-8.');return;}
    setBusy(true);
    try{await requestApi('/api/v1/auth/doi-mat-khau',{method:'PUT',body:JSON.stringify({matKhauCu:oldPassword,matKhauMoi:newPassword})});setOldPassword('');setNewPassword('');setConfirm('');await refresh();router.replace('/dang-nhap');}catch(e){setError(e instanceof Error?e.message:'Không đổi được mật khẩu.');}finally{setBusy(false);}
  }
  return <><div className="page-heading"><div><p className="eyebrow">TÀI KHOẢN CỦA BẠN</p><h1>Thông tin cá nhân</h1><p>Xem thông tin tài khoản và cập nhật mật khẩu.</p></div></div><div className="profile-grid"><section className="panel"><h2>{user.hoTen}</h2><dl className="profile-details"><dt>Tên đăng nhập</dt><dd>{user.tenDangNhap}</dd><dt>Vai trò</dt><dd>{roleNames[user.vaiTro]}</dd><dt>Mã hồ sơ</dt><dd>{user.maHoSo||'Không áp dụng'}</dd></dl></section><section className="panel"><h2>Đổi mật khẩu</h2><p className="muted">Sau khi đổi, bạn cần đăng nhập lại trên các thiết bị.</p><form onSubmit={submit} className="password-form"><label htmlFor="old-password"><span>Mật khẩu hiện tại</span><input id="old-password" type="password" autoComplete="current-password" required maxLength={72} disabled={busy} value={oldPassword} onChange={e=>setOldPassword(e.target.value)}/></label><label htmlFor="new-password"><span>Mật khẩu mới</span><input id="new-password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} disabled={busy} value={newPassword} onChange={e=>setNewPassword(e.target.value)}/><small>Ít nhất 8 ký tự; không quá 72 byte UTF-8.</small></label><label htmlFor="confirm-password"><span>Nhập lại mật khẩu mới</span><input id="confirm-password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} disabled={busy} value={confirm} onChange={e=>setConfirm(e.target.value)}/></label>{error&&<p role="alert" className="notice error">{error}</p>}<button className="button primary" disabled={busy}>{busy?'Đang lưu...':'Đổi mật khẩu'}</button></form></section></div></>;
}
