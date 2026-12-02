import type { Metadata } from "next";
import { Suspense } from "react";
import Navigation from "./components/navigation";
import "./globals.css";
export const metadata: Metadata = { title: "Quản lý giảng dạy", description: "Quản lý khoa, phòng học, môn học và học kỳ." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="vi"><body><div className="app-shell"><Suspense fallback={<aside className="sidebar">Quản lý giảng dạy</aside>}><Navigation /></Suspense><div className="main-shell"><header className="topbar"><span>Hệ thống quản lý giảng dạy</span><span className="local-badge">Môi trường nội bộ</span></header><main className="page-content"><Suspense fallback={<p role="status">Đang tải trang...</p>}>{children}</Suspense></main></div></div></body></html>;
}

