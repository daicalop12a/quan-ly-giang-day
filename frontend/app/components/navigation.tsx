"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { catalogs } from "../lib/catalogs";
import { useAuth, roleNames } from "./auth-provider";
export default function Navigation() {
  const path = usePathname();
  const { user } = useAuth();
  return <aside className="sidebar">
    <Link href="/" className="brand"><span className="brand-mark">GD</span><span>Quản lý giảng dạy<small>Không gian quản lý</small></span></Link>
    <p className="nav-label">ĐIỀU HÀNH</p>
    <nav aria-label="Điều hướng chính">
      <Link href="/" className={path === "/" ? "nav-link active" : "nav-link"} aria-current={path === "/" ? "page" : undefined}>Tổng quan</Link>
      {user?.vaiTro === 'QTV' && <><p className="nav-label">QUẢN TRỊ</p><Link href="/quan-tri/nguoi-dung" className={path === '/quan-tri/nguoi-dung' ? 'nav-link active' : 'nav-link'} aria-current={path === '/quan-tri/nguoi-dung' ? 'page' : undefined}>Quản lý tài khoản</Link></>}
      {user?.vaiTro === 'CANBO' && <><p className="nav-label">DANH MỤC</p>
      {Object.entries(catalogs).map(([slug,c]) => <Link key={slug} href={"/danh-muc/" + slug} className={path === "/danh-muc/" + slug ? "nav-link active" : "nav-link"} aria-current={path === "/danh-muc/" + slug ? "page" : undefined}>{c.title}</Link>)}</>}
      {['CANBO','GIANGVIEN'].includes(user?.vaiTro||'') && <><p className="nav-label">GIẢNG DẠY</p><Link href="/lop-hoc-phan" className={path==='/lop-hoc-phan'?'nav-link active':'nav-link'} aria-current={path==='/lop-hoc-phan'?'page':undefined}>{user?.vaiTro==='CANBO'?'Lớp học phần':'Lớp tôi phụ trách'}</Link></>}
      {Object.entries({...(user?.vaiTro==='QTV'?{'tai-khoan':'Sửa và khóa tài khoản'}:{}),...(['CANBO','GIANGVIEN','SINHVIEN'].includes(user?.vaiTro||'')?{'lich-hoc':'Lịch học / lịch dạy','diem-danh':'Điểm danh','bang-diem':'Bảng điểm','danh-gia':'Đánh giá','hoat-dong':'Hoạt động'}:{}),...(user?.vaiTro==='SINHVIEN'?{'dang-ky-hoc':'Đăng ký học'}:{}),...(user?.vaiTro==='CANBO'?{'bao-cao':'Báo cáo'}:{}),'ca-nhan':'Cập nhật hồ sơ'}).map(([slug,title])=><Link key={slug} href={'/nghiep-vu/'+slug} className={path==='/nghiep-vu/'+slug?'nav-link active':'nav-link'}>{title}</Link>)}
      <Link href="/ca-nhan" className={path === '/ca-nhan' ? 'nav-link active' : 'nav-link'} aria-current={path === '/ca-nhan' ? 'page' : undefined}>Tài khoản của tôi</Link>
    </nav>
    <div className="sidebar-note">{user ? roleNames[user.vaiTro] : 'Quản lý giảng dạy'}<br/>Quản lý dữ liệu nền cho học kỳ, môn học và tổ chức giảng dạy.</div>
  </aside>;
}

