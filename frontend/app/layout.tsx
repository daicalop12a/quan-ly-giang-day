import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthProvider } from "./components/auth-provider";
import AppShell from "./components/app-shell";
import "./globals.css";
import "./auth.css";
import "./accounts.css";
import "./classes.css";
import "./chatbot.css";
export const metadata: Metadata = { title: "Quản lý giảng dạy", description: "Quản lý khoa, phòng học, môn học và học kỳ." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="vi"><body><AuthProvider><Suspense fallback={<div className="session-screen" role="status">Đang tải hệ thống...</div>}><AppShell>{children}</AppShell></Suspense></AuthProvider></body></html>;
}

