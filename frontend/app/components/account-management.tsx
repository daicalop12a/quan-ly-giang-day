"use client";
import { useEffect,useRef,useState,type FormEvent } from 'react';
import { requestApi } from '../lib/http';
import { roleNames,type Role } from './auth-provider';

type Account={maNguoiDung:number;tenDangNhap:string;hoTen:string;email:string;soDienThoai:string|null;vaiTro:Role;maHoSo:string|null;maKhoa:string|null;tenKhoa:string|null;lopSinhHoat:string|null;namNhapHoc:number|null;hocVi:string|null;chuyenMon:string|null;trangThai:boolean;ngayTao:string};
type AccountList={items:Account[];total:number;page:number;pageSize:number};
type Faculty={maKhoa:string;tenKhoa:string};
type AccountForm={tenDangNhap:string;hoTen:string;email:string;soDienThoai:string;vaiTro:Role;matKhau:string;xacNhanMatKhau:string;maHoSo:string;maKhoa:string;lopSinhHoat:string;namNhapHoc:string;hocVi:string;chuyenMon:string};
const emptyForm=():AccountForm=>({tenDangNhap:'',hoTen:'',email:'',soDienThoai:'',vaiTro:'SINHVIEN',matKhau:'',xacNhanMatKhau:'',maHoSo:'',maKhoa:'',lopSinhHoat:'',namNhapHoc:'',hocVi:'',chuyenMon:''});
const roles=Object.keys(roleNames) as Role[];

export default function AccountManagement(){
  const [data,setData]=useState<AccountList>({items:[],total:0,page:1,pageSize:10});
  const [query,setQuery]=useState('');const [roleFilter,setRoleFilter]=useState('');const [page,setPage]=useState(1);const [revision,setRevision]=useState(0);
  const [loading,setLoading]=useState(true);const [error,setError]=useState('');const [notice,setNotice]=useState('');
  const [open,setOpen]=useState(false);const [form,setForm]=useState<AccountForm>(emptyForm);const [saving,setSaving]=useState(false);const [formError,setFormError]=useState('');const [showPassword,setShowPassword]=useState(false);
  const [faculties,setFaculties]=useState<Faculty[]>([]);const [facultyError,setFacultyError]=useState('');const [facultyLoading,setFacultyLoading]=useState(false);
  const modal=useRef<HTMLDivElement>(null);const opener=useRef<HTMLElement|null>(null);
  const hasProfile=form.vaiTro==='SINHVIEN'||form.vaiTro==='GIANGVIEN';
  useEffect(()=>{
    const controller=new AbortController();
    const timer=setTimeout(async()=>{
      setLoading(true);setError('');
      try{
        const params=new URLSearchParams({tuKhoa:query.trim(),trang:String(page),kichThuocTrang:'10'});
        if(roleFilter)params.set('vaiTro',roleFilter);
        const result=await requestApi<AccountList>('/api/v1/nguoi-dung?'+params,{signal:controller.signal});
        if(!controller.signal.aborted)setData(result);
      }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:'Không tải được danh sách tài khoản.');}
      finally{if(!controller.signal.aborted)setLoading(false);}
    },200);
    return()=>{clearTimeout(timer);controller.abort();};
  },[query,roleFilter,page,revision]);
  useEffect(()=>{
    if(!open)return;
    const controller=new AbortController();
    Promise.resolve().then(()=>{if(!controller.signal.aborted){setFacultyLoading(true);setFacultyError('');}});
    requestApi<Faculty[]>('/api/v1/nguoi-dung/khoa',{signal:controller.signal}).then(result=>{if(!controller.signal.aborted)setFaculties(result);}).catch(e=>{if(!controller.signal.aborted)setFacultyError(e.message);}).finally(()=>{if(!controller.signal.aborted)setFacultyLoading(false);});
    return()=>controller.abort();
  },[open]);
  useEffect(()=>{
    if(!open)return;
    const previous=document.body.style.overflow;document.body.style.overflow='hidden';
    modal.current?.querySelector<HTMLElement>('input:not(:disabled),select,button')?.focus();
    function key(event:KeyboardEvent){
      if(event.key==='Escape'&&!saving){setOpen(false);setForm(emptyForm());opener.current?.focus();}
      if(event.key==='Tab'){
        const nodes=modal.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled)');
        if(!nodes?.length)return;
        const first=nodes[0],last=nodes[nodes.length-1];
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
      }
    }
    document.addEventListener('keydown',key);
    return()=>{document.body.style.overflow=previous;document.removeEventListener('keydown',key);};
  },[open,saving]);
  function change(name:keyof AccountForm,value:string){setForm(current=>({...current,[name]:value}));}
  function changeRole(role:Role){setForm(current=>({...current,vaiTro:role,maHoSo:'',maKhoa:'',lopSinhHoat:'',namNhapHoc:'',hocVi:'',chuyenMon:''}));setFormError('');}
  function startCreate(){opener.current=document.activeElement as HTMLElement;setForm(emptyForm());setFormError('');setShowPassword(false);setOpen(true);setNotice('');}
  function close(){if(!saving){setOpen(false);setForm(emptyForm());opener.current?.focus();}}
  async function submit(event:FormEvent){
    event.preventDefault();if(saving)return;setFormError('');
    if(form.matKhau!==form.xacNhanMatKhau){setFormError('Hai lần nhập mật khẩu không khớp.');return;}
    if(form.matKhau.length<8||new TextEncoder().encode(form.matKhau).length>72){setFormError('Mật khẩu cần ít nhất 8 ký tự và không quá 72 byte UTF-8.');return;}
    const body={tenDangNhap:form.tenDangNhap,hoTen:form.hoTen,email:form.email,soDienThoai:form.soDienThoai||null,vaiTro:form.vaiTro,matKhau:form.matKhau,
      maHoSo:hasProfile?form.maHoSo:null,maKhoa:hasProfile?form.maKhoa:null,lopSinhHoat:form.vaiTro==='SINHVIEN'?form.lopSinhHoat:null,
      namNhapHoc:form.vaiTro==='SINHVIEN'?Number(form.namNhapHoc):null,hocVi:form.vaiTro==='GIANGVIEN'?(form.hocVi||null):null,chuyenMon:form.vaiTro==='GIANGVIEN'?(form.chuyenMon||null):null};
    setSaving(true);
    try{
      const result=await requestApi<{maNguoiDung:number;tenDangNhap:string;vaiTro:Role}>('/api/v1/nguoi-dung',{method:'POST',body:JSON.stringify(body)});
      setOpen(false);setForm(emptyForm());opener.current?.focus();
      setNotice('Đã tạo tài khoản '+result.tenDangNhap+'. Người dùng có thể đăng nhập ngay.');
      setQuery('');setRoleFilter('');setPage(1);setRevision(value=>value+1);
    }catch(e){setFormError(e instanceof Error?e.message:'Không tạo được tài khoản.');}
    finally{setSaving(false);}
  }
  const pages=Math.max(1,Math.ceil(data.total/10));
  return <>
    <div className="page-heading"><div><p className="eyebrow">QUẢN TRỊ HỆ THỐNG</p><h1>Quản lý tài khoản</h1><p>Tạo tài khoản và hồ sơ phù hợp với vai trò của người dùng.</p></div><button className="button primary" onClick={startCreate}>Tạo tài khoản</button></div>
    {notice&&<p className="notice success" role="status">{notice}</p>}{error&&<p className="notice error" role="alert">{error}</p>}
    <section className="panel list-panel"><div className="list-heading"><h2>Danh sách tài khoản <span className="count">{data.total}</span></h2><button className="button secondary" disabled={loading} onClick={()=>setRevision(value=>value+1)}>Làm mới</button></div>
    <div className="toolbar"><label className="search-label"><span>Tìm kiếm</span><input value={query} maxLength={100} placeholder="Tên đăng nhập, họ tên, email hoặc mã hồ sơ" onChange={e=>{setQuery(e.target.value);setPage(1);}}/></label><label><span>Vai trò</span><select value={roleFilter} onChange={e=>{setRoleFilter(e.target.value);setPage(1);}}><option value="">Tất cả vai trò</option>{roles.map(role=><option value={role} key={role}>{roleNames[role]}</option>)}</select></label></div>
    {loading?<div className="empty" role="status">Đang tải danh sách tài khoản...</div>:data.items.length===0?<div className="empty"><h3>Không có tài khoản phù hợp</h3><p>Thay đổi bộ lọc hoặc tạo tài khoản mới.</p></div>:<div className="table-wrap"><table><thead><tr>{['Người dùng','Tên đăng nhập','Vai trò','Email','Hồ sơ / Khoa','Trạng thái'].map(name=><th scope="col" key={name}>{name}</th>)}</tr></thead><tbody>{data.items.map(account=><tr key={account.maNguoiDung}><td>{account.hoTen}<small className="account-row-id">ID: {account.maNguoiDung}</small></td><td>{account.tenDangNhap}</td><td><span className="role-badge">{roleNames[account.vaiTro]}</span></td><td>{account.email}</td><td>{account.maHoSo||'—'}{account.tenKhoa&&<small className="account-row-id">{account.tenKhoa}</small>}</td><td><span className={account.trangThai?'badge enabled':'badge'}>{account.trangThai?'Đang hoạt động':'Đã khóa'}</span></td></tr>)}</tbody></table></div>}
    <div className="pagination"><span>{data.total} tài khoản · Trang {page}/{Math.max(page,pages)}</span><div><button className="button secondary" disabled={page<=1||loading} onClick={()=>setPage(value=>value-1)}>Trước</button><button className="button secondary" disabled={page>=pages||loading} onClick={()=>setPage(value=>value+1)}>Sau</button></div></div></section>
    {open&&<div className="modal-backdrop"><div ref={modal} className="modal account-modal" role="dialog" aria-modal="true" aria-labelledby="account-form-title"><div className="modal-heading"><h2 id="account-form-title">Tạo tài khoản mới</h2><button className="text-button neutral" disabled={saving} onClick={close}>Đóng</button></div><form onSubmit={submit}>
    <p className="muted form-intro">Các trường có dấu * là bắt buộc. Tài khoản mới được kích hoạt ngay sau khi tạo.</p>
    <div className="form-grid">
    <label><span>Tên đăng nhập *</span><input required autoComplete="off" minLength={3} maxLength={50} pattern="[A-Za-z0-9_.-]{3,50}" title="3–50 ký tự: chữ không dấu, số, _, . hoặc -" value={form.tenDangNhap} disabled={saving} onChange={e=>change('tenDangNhap',e.target.value)}/><small>Không dấu, không có khoảng trắng.</small></label>
    <label><span>Vai trò *</span><select value={form.vaiTro} disabled={saving} onChange={e=>changeRole(e.target.value as Role)}>{roles.map(role=><option key={role} value={role}>{roleNames[role]}</option>)}</select></label>
    <label><span>Họ tên *</span><input required maxLength={100} value={form.hoTen} disabled={saving} onChange={e=>change('hoTen',e.target.value)}/></label>
    <label><span>Email *</span><input type="email" required maxLength={100} value={form.email} disabled={saving} onChange={e=>change('email',e.target.value)}/></label>
    <label className="full-width"><span>Số điện thoại</span><input type="tel" maxLength={15} value={form.soDienThoai} disabled={saving} onChange={e=>change('soDienThoai',e.target.value)}/></label>
    <label><span>Mật khẩu ban đầu *</span><input type={showPassword?'text':'password'} autoComplete="new-password" required minLength={8} maxLength={72} value={form.matKhau} disabled={saving} onChange={e=>change('matKhau',e.target.value)}/><small>Ít nhất 8 ký tự; tối đa 72 byte UTF-8.</small></label>
    <label><span>Nhập lại mật khẩu *</span><input type={showPassword?'text':'password'} autoComplete="new-password" required minLength={8} maxLength={72} value={form.xacNhanMatKhau} disabled={saving} onChange={e=>change('xacNhanMatKhau',e.target.value)}/></label>
    <label className="account-checkbox full-width"><input type="checkbox" checked={showPassword} onChange={e=>setShowPassword(e.target.checked)}/><span>Hiện mật khẩu</span></label>
    {hasProfile&&<><div className="full-width account-section-title">Hồ sơ {form.vaiTro==='SINHVIEN'?'sinh viên':'giảng viên'}</div>
    <label><span>{form.vaiTro==='SINHVIEN'?'Mã sinh viên':'Mã giảng viên'} *</span><input required maxLength={12} pattern="[A-Za-z0-9_-]{1,12}" value={form.maHoSo} disabled={saving} onChange={e=>change('maHoSo',e.target.value)}/></label>
    <label><span>Khoa *</span><select required value={form.maKhoa} disabled={saving||facultyLoading} onChange={e=>change('maKhoa',e.target.value)}><option value="">{facultyLoading?'Đang tải khoa...':'Chọn khoa'}</option>{faculties.map(f=><option value={f.maKhoa} key={f.maKhoa}>{f.tenKhoa} ({f.maKhoa})</option>)}</select></label>
    {form.vaiTro==='SINHVIEN'?<><label><span>Lớp sinh hoạt *</span><input required maxLength={20} value={form.lopSinhHoat} disabled={saving} onChange={e=>change('lopSinhHoat',e.target.value)}/></label><label><span>Năm nhập học *</span><input type="number" required min={1900} max={9999} step={1} value={form.namNhapHoc} disabled={saving} onChange={e=>change('namNhapHoc',e.target.value)}/></label></>:<><label><span>Học vị</span><input maxLength={50} value={form.hocVi} disabled={saving} onChange={e=>change('hocVi',e.target.value)}/></label><label><span>Chuyên môn</span><input maxLength={100} value={form.chuyenMon} disabled={saving} onChange={e=>change('chuyenMon',e.target.value)}/></label></>}
    {facultyError&&<p role="alert" className="notice error full-width">{facultyError}</p>}{!facultyLoading&&!facultyError&&faculties.length===0&&<p className="notice error full-width">Chưa có khoa đang hoạt động. Cán bộ cần khai báo khoa trước khi tạo hồ sơ giảng viên hoặc sinh viên.</p>}</>}
    </div>{formError&&<p role="alert" className="notice error account-form-error">{formError}</p>}<div className="form-actions"><button type="button" className="button secondary" disabled={saving} onClick={close}>Hủy</button><button type="submit" className="button primary" disabled={saving||(hasProfile&&(facultyLoading||Boolean(facultyError)||faculties.length===0))}>{saving?'Đang tạo...':'Tạo tài khoản'}</button></div>
    </form></div></div>}
  </>;
}
