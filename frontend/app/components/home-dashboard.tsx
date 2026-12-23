"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, catalogs, type Row } from "../lib/catalogs";
import { useAuth, roleNames } from './auth-provider';
export default function Home() {
  const { user } = useAuth();
  if (!user) return null;
  if (user.vaiTro === 'CANBO') return <CatalogDashboard />;
  if (user.vaiTro === 'QTV') return <><div className="page-heading"><div><p className="eyebrow">QUẢN TRỊ VIÊN</p><h1>Xin chào, {user.hoTen}</h1><p>Chuẩn bị tài khoản để mọi người sử dụng hệ thống.</p></div></div><section className="panel account-admin-card"><h2>Quản lý tài khoản</h2><p className="muted">Tạo tài khoản quản trị, cán bộ, giảng viên và sinh viên. Hồ sơ được nhập theo đúng vai trò.</p><Link href="/quan-tri/nguoi-dung" className="button primary">Mở quản lý tài khoản</Link></section><section className="panel"><h2>Tài khoản cá nhân</h2><p className="muted">Xem thông tin đăng nhập và đổi mật khẩu của bạn.</p><Link href="/ca-nhan" className="text-button">Xem tài khoản của tôi</Link></section></>;
  if (user.vaiTro === 'GIANGVIEN') return <><div className="page-heading"><div><p className="eyebrow">GIẢNG VIÊN</p><h1>Xin chào, {user.hoTen}</h1><p>Xem các lớp học phần được phân công cho bạn.</p></div></div><section className="panel"><h2>Lớp tôi phụ trách</h2><p className="muted">Danh sách lớp, môn học, học kỳ và sĩ số hiện tại.</p><Link className="button primary" href="/lop-hoc-phan">Xem lớp được phân công</Link></section></>;
  const plans = ['Đăng ký lớp học phần và xem lịch học', 'Xem điểm, chuyên cần và đánh giá giảng dạy', 'Đăng ký hoạt động'];
  return <><div className="page-heading"><div><p className="eyebrow">{roleNames[user.vaiTro].toLocaleUpperCase('vi')}</p><h1>Xin chào, {user.hoTen}</h1><p>Bạn đã đăng nhập bằng tài khoản {user.tenDangNhap}.</p></div></div><section className="panel welcome-panel"><div><h2>Tài khoản đã sẵn sàng</h2><p>Bạn có thể xem thông tin tài khoản, đổi mật khẩu và đăng xuất. Các chức năng nghiệp vụ dưới đây sẽ được triển khai ở giai đoạn tiếp theo.</p><Link href="/ca-nhan" className="button primary">Tài khoản của tôi</Link></div><div className="guide-box"><h3>Chức năng sắp triển khai</h3><ul className="upcoming-list">{plans.map(item=><li key={item}>{item}</li>)}</ul></div></section></>;
}
function CatalogDashboard() {
  const [counts,setCounts] = useState<Record<string,number>>({});
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(true);
  const [reload,setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true); setError("");
      try {
        const results = await Promise.all(Object.keys(catalogs).map(async slug => [slug,(await api<Row[]>("/api/" + slug, { signal: controller.signal })).length] as const));
        if (!controller.signal.aborted) setCounts(Object.fromEntries(results));
      } catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Không tải được dữ liệu."); }
      finally { if (!controller.signal.aborted) setLoading(false); }
    }
    load(); return () => controller.abort();
  },[reload]);
  return <>
    <div className="page-heading"><div><p className="eyebrow">TỔNG QUAN</p><h1>Sẵn sàng cho học kỳ mới</h1><p>Quản lý tập trung các danh mục phục vụ giảng dạy.</p></div><button className="button secondary" onClick={() => setReload(x=>x+1)} disabled={loading}>Làm mới</button></div>
    {error && <div className="notice error" role="alert">{error}</div>}
    <div className="stat-grid">{Object.entries(catalogs).map(([slug,c],i) => <Link href={"/danh-muc/" + slug} className={"stat-card accent-" + i} key={slug}><span>{c.title}</span><strong>{loading || error ? "—" : counts[slug]}</strong><small>Xem danh sách</small></Link>)}</div>
    <section className="panel welcome-panel"><div><p className="eyebrow">BẮT ĐẦU</p><h2>Dữ liệu rõ ràng, quản lý thuận tiện</h2><p>Thêm khoa trước, sau đó khai báo phòng học, học kỳ và môn học. Môn học được liên kết với khoa quản lý.</p><Link className="button primary" href="/danh-muc/khoa">Quản lý khoa</Link></div><div className="guide-box"><h3>Thứ tự chuẩn bị</h3><ol><li>Khai báo khoa quản lý</li><li>Chuẩn bị phòng học</li><li>Thiết lập các mốc học kỳ</li><li>Khai báo môn học và tỷ lệ điểm</li></ol></div></section>
    <section className="panel"><h2>Lớp học phần</h2><p className="muted">Tạo lớp và phân công giảng viên sau khi chuẩn bị môn học, học kỳ.</p><Link href="/lop-hoc-phan" className="button primary">Quản lý lớp học phần</Link></section>
    <section className="panel"><h2>Danh mục đang hỗ trợ</h2><p className="muted">Mở một danh mục để thêm, chỉnh sửa, tìm kiếm và quản lý trạng thái.</p><div className="quick-links">{Object.entries(catalogs).map(([slug,c])=><Link href={"/danh-muc/" + slug} key={slug}>{c.title}<span>Mở danh sách</span></Link>)}</div></section>
  </>;
}

