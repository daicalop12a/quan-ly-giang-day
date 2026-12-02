"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, catalogs, type Row } from "./lib/catalogs";
export default function Home() {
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
    <section className="panel"><h2>Danh mục đang hỗ trợ</h2><p className="muted">Mở một danh mục để thêm, chỉnh sửa, tìm kiếm và quản lý trạng thái.</p><div className="quick-links">{Object.entries(catalogs).map(([slug,c])=><Link href={"/danh-muc/" + slug} key={slug}>{c.title}<span>Mở danh sách</span></Link>)}</div></section>
  </>;
}

