"use client";
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {requestApi} from '../lib/http';
import {useAuth} from './auth-provider';

const states:Record<string,string>={MOI_TAO:'Mới tạo',MO_DANG_KY:'Mở đăng ký',DANG_HOC:'Đang học',KET_THUC:'Kết thúc',HUY:'Đã hủy'};
const transitions:Record<string,string[]>={MOI_TAO:['MO_DANG_KY','HUY'],MO_DANG_KY:['MOI_TAO','DANG_HOC','HUY'],DANG_HOC:['KET_THUC','HUY'],KET_THUC:[],HUY:[]};
type ClassRow={maLopHocPhan:string;maMonHoc:string;tenMonHoc:string;maHocKy:string;tenHocKy:string;namHoc:string;siSoToiDa:number;siSoHienTai:number;soBuoiHoc:number;trangThai:string;daKhoaDiem:boolean;maGiangVien:number|null;tenGiangVien:string|null;maHoSoGiangVien:string|null;ngayPhanCong:string|null;tenNguoiPhanCong:string|null};
type Page={items:ClassRow[];total:number;page:number;pageSize:number};
type Choices={monHoc:{maMonHoc:string;tenMonHoc:string;trangThai:boolean;khoaHoatDong:boolean}[];hocKy:{maHocKy:string;tenHocKy:string;namHoc:string}[];giangVien:{maNguoiDung:number;hoTen:string;maHoSo:string}[]};
type Editor={mode:'create'|'edit'|'assign'|'status';row?:ClassRow};
type Fields={maLopHocPhan:string;maMonHoc:string;maHocKy:string;siSoToiDa:string;maGiangVien:string;trangThai:string};
const empty:Fields={maLopHocPhan:'',maMonHoc:'',maHocKy:'',siSoToiDa:'40',maGiangVien:'',trangThai:'MOI_TAO'};
const api='/api/v1/lop-hoc-phan';
const errorText=(e:unknown)=>e instanceof Error?e.message:'Không thể xử lý yêu cầu.';

export default function ClassManagement(){
 const {user}=useAuth();const manage=user?.vaiTro==='CANBO';
 const [data,setData]=useState<Page>({items:[],total:0,page:1,pageSize:10});
 const [query,setQuery]=useState(''),[semester,setSemester]=useState(''),[status,setStatus]=useState(''),[page,setPage]=useState(1),[reload,setReload]=useState(0);
 const [loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [editor,setEditor]=useState<Editor|null>(null),[choices,setChoices]=useState<Choices>({monHoc:[],hocKy:[],giangVien:[]}),[fields,setFields]=useState<Fields>(empty);
 const [opening,setOpening]=useState(false),[saving,setSaving]=useState(false),[formError,setFormError]=useState('');
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  const controller=new AbortController();
  const timer=setTimeout(()=>{
   setLoading(true);setError('');
   const params=new URLSearchParams({tuKhoa:query,maHocKy:semester,trangThai:status,trang:String(page),kichThuocTrang:'10'});
   requestApi<Page>(api+'?'+params,{signal:controller.signal}).then(v=>{if(!controller.signal.aborted)setData(v);}).catch(e=>{if(!controller.signal.aborted){setError(errorText(e));setData({items:[],total:0,page:1,pageSize:10});}}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  },200);
  return()=>{clearTimeout(timer);controller.abort();};
 },[query,semester,status,page,reload]);
 useEffect(()=>{if(editor && dialog.current && !dialog.current.open)dialog.current.showModal();},[editor]);
 const pages=Math.max(1,Math.ceil(data.total/10));
 function close(){if(!saving){dialog.current?.close();setEditor(null);setFormError('');}}
 async function open(mode:Editor['mode'],row?:ClassRow){
  setOpening(true);setError('');setFormError('');
  try{
   if(mode!=='status')setChoices(await requestApi<Choices>(api+'/lua-chon'));
   setFields(row?{maLopHocPhan:row.maLopHocPhan,maMonHoc:row.maMonHoc,maHocKy:row.maHocKy,siSoToiDa:String(row.siSoToiDa),maGiangVien:row.maGiangVien===null?'':String(row.maGiangVien),trangThai:transitions[row.trangThai]?.[0]||row.trangThai}:{...empty});
   setEditor({mode,row});
  }catch(e){setError(errorText(e));}finally{setOpening(false);}
 }
 function change(key:keyof Fields,value:string){setFields(f=>({...f,[key]:value}));}
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(!editor||saving)return;
  setSaving(true);setFormError('');setNotice('');
  const {mode,row}=editor;
  const path=mode==='create'?api:api+'/'+encodeURIComponent(row!.maLopHocPhan)+(mode==='assign'?'/phan-cong':mode==='status'?'/trang-thai':'');
  const body=mode==='assign'?{maGiangVien:fields.maGiangVien?Number(fields.maGiangVien):null}:mode==='status'?{trangThai:fields.trangThai}:{maLopHocPhan:fields.maLopHocPhan.trim(),maMonHoc:fields.maMonHoc,maHocKy:fields.maHocKy,siSoToiDa:Number(fields.siSoToiDa),...(mode==='create'?{maGiangVien:fields.maGiangVien?Number(fields.maGiangVien):null}:{})};
  try{
   await requestApi(path,{method:mode==='create'?'POST':mode==='edit'?'PUT':'PATCH',body:JSON.stringify(body)});
   dialog.current?.close();setEditor(null);setNotice(mode==='create'?'Đã tạo lớp học phần ở trạng thái Mới tạo.':'Đã lưu thay đổi.');
   if(mode==='create'){setQuery('');setSemester('');setStatus('');}setPage(1);setReload(v=>v+1);
  }catch(e){setFormError(errorText(e));}finally{setSaving(false);}
 }
 const activeSubjects=choices.monHoc.filter(m=>m.trangThai&&m.khoaHoatDong||editor?.mode==='edit'&&m.maMonHoc===fields.maMonHoc);
 const row=editor?.row;
 const canChangeSubject=editor?.mode==='create'||row?.trangThai==='MOI_TAO'&&row.soBuoiHoc===0&&row.siSoHienTai===0;
 const noOptions=(editor?.mode==='create'||editor?.mode==='edit')&&(!activeSubjects.length||!choices.hocKy.length);
 const title=editor?.mode==='create'?'Tạo lớp học phần':editor?.mode==='edit'?'Sửa lớp học phần':editor?.mode==='assign'?'Phân công giảng viên':'Đổi trạng thái lớp';
 return <>
  <div className="page-heading"><div><p className="eyebrow">GIẢNG DẠY</p><h1>{manage?'Quản lý lớp học phần':'Lớp tôi phụ trách'}</h1><p>{manage?'Mở lớp, thiết lập sĩ số và phân công giảng viên.':'Danh sách chỉ gồm các lớp được phân công cho tài khoản của bạn.'}</p></div>{manage&&<button className="button primary" disabled={opening} onClick={()=>open('create')}>{opening?'Đang tải...':'Tạo lớp học phần'}</button>}</div>
  {notice&&<p className="notice success" role="status">{notice}</p>}{error&&<p className="notice error" role="alert">{error}</p>}
  {manage&&<p className="notice class-note">Lớp mới ở trạng thái <strong>Mới tạo</strong>. Cần phân công giảng viên và xếp buổi học trước khi mở đăng ký. Chức năng xếp lịch sẽ được bổ sung ở bước tiếp theo.</p>}
  <section className="panel list-panel" aria-busy={loading}>
   <div className="list-heading"><h2>Danh sách lớp <span className="count">{loading?'…':data.total}</span></h2><button className="button secondary" onClick={()=>setReload(v=>v+1)} disabled={loading}>Làm mới</button></div>
   <div className="toolbar class-toolbar"><label className="search-label"><span>Tìm kiếm</span><input value={query} maxLength={100} placeholder="Mã lớp, môn học hoặc giảng viên" onChange={e=>{setQuery(e.target.value);setPage(1);}}/></label><label><span>Mã học kỳ</span><input value={semester} maxLength={10} placeholder="Tất cả học kỳ" onChange={e=>{setSemester(e.target.value.trim().toUpperCase());setPage(1);}}/></label><label><span>Trạng thái</span><select value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">Tất cả trạng thái</option>{Object.entries(states).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></div>
   {loading?<div className="empty" role="status">Đang tải danh sách lớp...</div>:data.items.length===0?<div className="empty"><h3>{error?'Chưa tải được danh sách':'Chưa có lớp phù hợp'}</h3><p>{manage?'Tạo lớp mới hoặc kiểm tra bộ lọc.':'Các lớp được cán bộ phân công sẽ xuất hiện ở đây.'}</p></div>:<div className="table-wrap"><table><thead><tr><th>Lớp / Môn học</th><th>Học kỳ</th><th>Giảng viên</th><th>Sĩ số</th><th>Buổi học</th><th>Trạng thái</th>{manage&&<th>Thao tác</th>}</tr></thead><tbody>{data.items.map(item=>{
    const locked=['KET_THUC','HUY'].includes(item.trangThai)||item.daKhoaDiem;
    return <tr key={item.maLopHocPhan}><td>{item.maLopHocPhan}<small className="class-detail">{item.tenMonHoc} ({item.maMonHoc})</small></td><td>{item.tenHocKy}<small className="class-detail">{item.maHocKy} · {item.namHoc}</small></td><td>{item.tenGiangVien||'Chưa phân công'}<small className="class-detail">{item.maHoSoGiangVien||''}</small></td><td>{item.siSoHienTai}/{item.siSoToiDa}</td><td>{item.soBuoiHoc}</td><td><span className={'badge '+(item.trangThai==='MO_DANG_KY'?'enabled':'')}>{states[item.trangThai]||item.trangThai}</span>{item.daKhoaDiem&&<small className="class-detail">Đã khóa điểm</small>}</td>{manage&&<td><div className="row-actions"><button className="text-button" disabled={opening||locked} onClick={()=>open('edit',item)}>Sửa</button><button className="text-button" disabled={opening||locked} onClick={()=>open('assign',item)}>Phân công</button><button className="text-button" disabled={opening||!transitions[item.trangThai]?.length} onClick={()=>open('status',item)}>Trạng thái</button></div></td>}</tr>;
   })}</tbody></table></div>}
   <div className="pagination"><span>{data.total} lớp · Trang {page}/{pages}</span><div><button className="button secondary" disabled={loading||page<=1} onClick={()=>setPage(v=>v-1)}>Trước</button><button className="button secondary" disabled={loading||page>=pages} onClick={()=>setPage(v=>v+1)}>Sau</button></div></div>
  </section>
  {editor&&<dialog ref={dialog} className="modal class-dialog" aria-labelledby="class-editor-title" onCancel={e=>{e.preventDefault();close();}}>
   <div className="modal-heading"><h2 id="class-editor-title">{title}</h2><button className="text-button" type="button" disabled={saving} onClick={close}>Đóng</button></div>
   <form onSubmit={submit}>{row&&<p className="form-intro">Lớp <strong>{row.maLopHocPhan}</strong> · {row.tenMonHoc}</p>}{formError&&<p className="notice error" role="alert">{formError}</p>}
    <fieldset className="class-fieldset" disabled={saving}>
     {(editor.mode==='create'||editor.mode==='edit')&&<>
      {noOptions&&<p className="notice error" role="alert">Cần khai báo môn học có khoa đang hoạt động và học kỳ trước khi tạo lớp.</p>}
      <div className="form-grid"><label><span>Mã lớp học phần *</span><input value={fields.maLopHocPhan} required maxLength={20} pattern="[A-Za-z0-9_-]+" disabled={editor.mode==='edit'} onChange={e=>change('maLopHocPhan',e.target.value.toUpperCase())}/><small>Không dấu, không khoảng trắng; tối đa 20 ký tự.</small></label><label><span>Sĩ số tối đa *</span><input type="number" value={fields.siSoToiDa} required min={1} max={32767} step={1} onChange={e=>change('siSoToiDa',e.target.value)}/></label>
      <label><span>Môn học *</span><select value={fields.maMonHoc} required disabled={!canChangeSubject} onChange={e=>change('maMonHoc',e.target.value)}><option value="">Chọn môn học</option>{activeSubjects.map(m=><option key={m.maMonHoc} value={m.maMonHoc}>{m.tenMonHoc} ({m.maMonHoc}){!m.trangThai||!m.khoaHoatDong?' — ngừng hoạt động':''}</option>)}</select></label>
      <label><span>Học kỳ *</span><select value={fields.maHocKy} required disabled={!canChangeSubject} onChange={e=>change('maHocKy',e.target.value)}><option value="">Chọn học kỳ</option>{choices.hocKy.map(h=><option key={h.maHocKy} value={h.maHocKy}>{h.tenHocKy} · {h.namHoc} ({h.maHocKy})</option>)}</select></label></div>
      {editor.mode==='edit'&&<p className="muted class-help">Chỉ đổi môn/học kỳ khi lớp mới tạo và chưa phát sinh buổi học hoặc đăng ký. Sĩ số phải đủ cho sinh viên đang đăng ký và không vượt sức chứa phòng.</p>}
     </>}
     {(editor.mode==='create'||editor.mode==='assign')&&<label className="class-teacher"><span>Giảng viên phụ trách</span><select value={fields.maGiangVien} onChange={e=>change('maGiangVien',e.target.value)}><option value="" disabled={editor.mode==='assign'&&row?.trangThai!=='MOI_TAO'}>Chưa phân công</option>{row?.maGiangVien&&!choices.giangVien.some(g=>g.maNguoiDung===row.maGiangVien)&&<option value={row.maGiangVien} disabled>{row.tenGiangVien} — không còn hoạt động</option>}{choices.giangVien.map(g=><option key={g.maNguoiDung} value={g.maNguoiDung}>{g.hoTen} ({g.maHoSo||g.maNguoiDung})</option>)}</select><small>{choices.giangVien.length?'Chỉ chọn tài khoản giảng viên đang hoạt động.':'Chưa có giảng viên đang hoạt động. Nhờ quản trị tạo tài khoản giảng viên trước.'}</small></label>}
     {editor.mode==='assign'&&<p className="muted class-help">Hệ thống kiểm tra trùng lịch khi đổi giảng viên. Chỉ gỡ phân công ở trạng thái Mới tạo.</p>}
     {editor.mode==='status'&&<><p>Trạng thái hiện tại: <strong>{states[row!.trangThai]}</strong></p><label><span>Chuyển sang *</span><select value={fields.trangThai} required onChange={e=>change('trangThai',e.target.value)}>{transitions[row!.trangThai].filter(s=>!row!.daKhoaDiem||s==='KET_THUC').map(s=><option key={s} value={s}>{states[s]}</option>)}</select></label><p className="muted class-help">Mở đăng ký cần giảng viên đang hoạt động và ít nhất một buổi học. Hủy lớp hoặc đưa về Mới tạo cần xử lý hết đăng ký đang có. Lớp đã hủy/kết thúc không mở lại trong chức năng này.</p></>}
    </fieldset>
    <div className="form-actions"><button type="button" className="button secondary" disabled={saving} onClick={close}>Hủy</button><button className="button primary" disabled={saving||!!noOptions||(editor.mode==='assign'&&!!fields.maGiangVien&&!choices.giangVien.some(g=>String(g.maNguoiDung)===fields.maGiangVien))}>{saving?'Đang lưu...':editor.mode==='create'?'Tạo lớp':'Lưu thay đổi'}</button></div>
   </form>
  </dialog>}
 </>;
}
