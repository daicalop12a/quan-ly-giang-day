"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { catalogs } from "../lib/catalogs";
export default function Navigation() {
  const path = usePathname();
  return <aside className="sidebar">
    <Link href="/" className="brand"><span className="brand-mark">GD</span><span>Quản lý giảng dạy<small>Không gian quản lý</small></span></Link>
    <p className="nav-label">ĐIỀU HÀNH</p>
    <nav aria-label="Điều hướng chính">
      <Link href="/" className={path === "/" ? "nav-link active" : "nav-link"} aria-current={path === "/" ? "page" : undefined}>Tổng quan</Link>
      <p className="nav-label">DANH MỤC</p>
      {Object.entries(catalogs).map(([slug,c]) => <Link key={slug} href={"/danh-muc/" + slug} className={path === "/danh-muc/" + slug ? "nav-link active" : "nav-link"} aria-current={path === "/danh-muc/" + slug ? "page" : undefined}>{c.title}</Link>)}
    </nav>
    <div className="sidebar-note">Quản lý dữ liệu nền cho học kỳ, môn học và tổ chức giảng dạy.</div>
  </aside>;
}

