"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { ApiError, requestApi } from '../lib/http';
export type Role = 'QTV' | 'CANBO' | 'GIANGVIEN' | 'SINHVIEN';
export type User = { maNguoiDung: number; tenDangNhap: string; hoTen: string; vaiTro: Role; maHoSo: string | null };
export const roleNames: Record<Role,string> = { QTV:'Quản trị viên', CANBO:'Cán bộ quản lý', GIANGVIEN:'Giảng viên', SINHVIEN:'Sinh viên' };
type AuthContextType = { user: User | null; loading: boolean; sessionError: string; login: (name: string,password: string) => Promise<void>; logout: () => Promise<void>; refresh: () => Promise<void> };
const AuthContext = createContext<AuthContextType | null>(null);
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('Thiếu AuthProvider');
  return value;
}
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user,setUser] = useState<User | null>(null);
  const [loading,setLoading] = useState(true);
  const [sessionError,setSessionError] = useState('');
  const version = useRef(0);
  const channel = useRef<BroadcastChannel | null>(null);
  const refresh = useCallback(async (signal?: AbortSignal) => {
    const current = ++version.current;
    try {
      const value = await requestApi<User>('/api/v1/auth/me',{signal});
      if (current === version.current && !signal?.aborted) {setUser(value);setSessionError('');}
    } catch(error) {
      if(current !== version.current || signal?.aborted) return;
      setUser(null);
      setSessionError(error instanceof ApiError && error.status === 401 ? '' : error instanceof Error ? error.message : 'Không kiểm tra được phiên đăng nhập.');
    } finally { if(current === version.current && !signal?.aborted) setLoading(false); }
  },[]);
  const clear = useCallback(() => { version.current++;setUser(null);setLoading(false);setSessionError(''); },[]);
  useEffect(()=>{
    const controller = new AbortController();
    Promise.resolve().then(()=>{if(!controller.signal.aborted)return refresh(controller.signal);});
    const expired = () => { refresh(); };
    const focus = () => { refresh(); };
    window.addEventListener('qlgd:session-expired',expired);
    window.addEventListener('focus',focus);
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel('qlgd-auth'); channel.current=bc;
      bc.onmessage = event => { if(event.data === 'logout') clear(); else if(event.data === 'login') refresh(); };
    }
    const invalidate=()=>{version.current++;};
    return ()=>{controller.abort();invalidate();window.removeEventListener('qlgd:session-expired',expired);window.removeEventListener('focus',focus);channel.current?.close();channel.current=null;};
  },[refresh,clear]);
  async function login(name: string,password: string) {
    const value = await requestApi<User>('/api/v1/auth/login',{method:'POST',body:JSON.stringify({tenDangNhap:name,matKhau:password})});
    version.current++;setUser(value);setLoading(false);setSessionError('');channel.current?.postMessage('login');
  }
  async function logout() {
    await requestApi('/api/v1/auth/logout',{method:'POST',body:'{}'});
    clear();channel.current?.postMessage('logout');
  }
  return <AuthContext.Provider value={{user,loading,sessionError,login,logout,refresh}}>{children}</AuthContext.Provider>;
}
