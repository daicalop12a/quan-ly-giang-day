"use client";
import { useEffect, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import Navigation from './navigation';
import Chatbot from './chatbot';
import { useAuth, roleNames } from './auth-provider';
export default function AppShell({children}:{children:ReactNode}) {
  const {user,loading,sessionError,logout,refresh} = useAuth();
  const path = usePathname();
  const router = useRouter();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const isLogin = path === '/dang-nhap';
  useEffect(()=>{
    if(loading || sessionError) return;
    if(!user && !isLogin) router.replace('/dang-nhap');
    else if(user && isLogin) router.replace('/');
  },[user,loading,sessionError,isLogin,router]);
  if(isLogin) return <>{children}</>;
  if(loading) return <div className="session-screen" role="status">Đang kiểm tra phiên đăng nhập...</div>;
  if(sessionError) return <div className="session-screen"><section className="panel"><h1>Chưa kết nối được hệ thống</h1><p role="alert">{sessionError}</p><button className="button primary" onClick={()=>refresh()}>Thử lại</button></section></div>;
  if(!user) return <div className="session-screen" role="status">Đang chuyển đến trang đăng nhập...</div>;
  const operation=path.startsWith('/nghiep-vu/')?path.split('/')[2]:null;
  const operationRoles:Record<string,string[]>={'tai-khoan':['QTV'],'ca-nhan':['QTV','CANBO','GIANGVIEN','SINHVIEN'],'bao-cao':['CANBO'],'dang-ky-hoc':['SINHVIEN'],'lich-hoc':['CANBO','GIANGVIEN','SINHVIEN'],'diem-danh':['CANBO','GIANGVIEN','SINHVIEN'],'bang-diem':['CANBO','GIANGVIEN','SINHVIEN'],'danh-gia':['CANBO','GIANGVIEN','SINHVIEN'],'hoat-dong':['CANBO','GIANGVIEN','SINHVIEN']};
  const forbidden = (operation!==null&&!operationRoles[operation]?.includes(user.vaiTro)) || (path.startsWith('/lop-hoc-phan') && !['CANBO','GIANGVIEN'].includes(user.vaiTro)) || (path.startsWith('/danh-muc/') && user.vaiTro !== 'CANBO') || (path.startsWith('/quan-tri/') && user.vaiTro !== 'QTV');
  const forbiddenTitle = operation ? 'Tài khoản không được sử dụng chức năng này' : path.startsWith('/lop-hoc-phan') ? 'Chức năng dành cho cán bộ và giảng viên' : path.startsWith('/quan-tri/') ? 'Chức năng dành cho quản trị viên' : 'Chức năng dành cho cán bộ quản lý';
  async function signOut() {
    setBusy(true);setError('');
    try{await logout();router.replace('/dang-nhap');}catch(e){setError(e instanceof Error?e.message:'Không thể đăng xuất.');}finally{setBusy(false);}
  }
  return <div className="app-shell"><Navigation/><div className="main-shell"><header className="topbar"><span>Hệ thống quản lý giảng dạy</span><div className="account-toolbar"><Link href="/ca-nhan" className="account-summary"><strong>{user.hoTen}</strong><small>{roleNames[user.vaiTro]}</small></Link><button className="button secondary" disabled={busy} onClick={signOut}>{busy?'Đang thoát...':'Đăng xuất'}</button></div></header><main className="page-content">{error&&<p role="alert" className="notice error">{error}</p>}{forbidden?<section className="panel"><p className="eyebrow">KHÔNG ĐỦ QUYỀN</p><h1>{forbiddenTitle}</h1><p className="muted">Tài khoản hiện tại không được truy cập chức năng này.</p><Link href="/" className="button primary">Về tổng quan</Link></section>:<div key={user.maNguoiDung}>{children}<Chatbot key={user.maNguoiDung+':'+user.vaiTro}/></div>}</main></div></div>;
}
