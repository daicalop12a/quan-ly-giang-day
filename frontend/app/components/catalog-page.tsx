"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { api, choiceLabels, type Catalog, type Field, type Row } from "../lib/catalogs";
function labelValue(field: Field, value: Row[string]) {
  if (value === null || value === undefined || value === "") return "—";
  if (field.type === "date" || field.type === "datetime") {
    const text = String(value);
    const date = text.slice(0,10).split("-").reverse().join("/");
    return field.type === "datetime" ? date + " " + text.slice(11,16) : date;
  }
  return choiceLabels[String(value)] || String(value);
}
export default function CatalogPage({ slug,catalog }: { slug: string; catalog: Catalog }) {
  const [rows,setRows] = useState<Row[]>([]);
  const [khoa,setKhoa] = useState<Row[]>([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [query,setQuery] = useState("");
  const [filter,setFilter] = useState("all");
  const [form,setForm] = useState<Record<string,string> | null>(null);
  const [editing,setEditing] = useState<string | null>(null);
  const [saving,setSaving] = useState(false);
  const [formError,setFormError] = useState("");
  const [notice,setNotice] = useState("");
  const [page,setPage] = useState(1);
  const modalRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const needsKhoa = catalog.fields.some(f=>f.type === "khoa");
  const load = useCallback(async (signal?: AbortSignal) => {
    const [data,faculties] = await Promise.all([api<Row[]>("/api/" + slug,{signal}),needsKhoa ? api<Row[]>("/api/khoa",{signal}) : Promise.resolve([])]);
    if (!signal?.aborted) { setRows(data); setKhoa(faculties); setError(""); }
  },[slug,needsKhoa]);
  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(()=>load(controller.signal)).catch(e=>{ if (!controller.signal.aborted) setError(e.message); }).finally(()=>{if(!controller.signal.aborted) setLoading(false);});
    return ()=>controller.abort();
  },[load]);
  const modalOpen = form !== null;
  const closeForm = useCallback(() => { if (!saving) { setForm(null); returnFocus.current?.focus(); } },[saving]);
  useEffect(()=>{
    if (!modalOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const first = modalRef.current?.querySelector<HTMLElement>("input:not(:disabled), select, button");
    first?.focus();
    function key(event: KeyboardEvent) {
      if (event.key === "Escape") closeForm();
      if (event.key === "Tab") {
        const nodes = modalRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled)');
        if (!nodes?.length) return;
        const first=nodes[0], last=nodes[nodes.length-1];
        if(event.shiftKey && document.activeElement===first){event.preventDefault();last.focus();}
        else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first.focus();}
      }
    }
    document.addEventListener("keydown",key);
    return ()=>{document.body.style.overflow=previous;document.removeEventListener("keydown",key);};
  },[modalOpen,closeForm]);
  function openForm(row?: Row) {
    returnFocus.current=document.activeElement as HTMLElement;
    setEditing(row ? String(row[catalog.key]) : null);
    setForm(Object.fromEntries(catalog.fields.map(f=>[f.name,row?.[f.name] == null ? "" : ["date","datetime"].includes(f.type) ? String(row[f.name]).slice(0,f.type==="date"?10:16) : String(row[f.name])])));
    setFormError(""); setNotice("");
  }
  async function refresh() {
    setLoading(true);
    try { await load(); } catch(e) { setError(e instanceof Error ? e.message : "Không tải được dữ liệu."); }
    finally {setLoading(false);}
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form || saving) return;
    setSaving(true);setFormError("");setNotice("");
    const body = Object.fromEntries(catalog.fields.map(f=>[f.name,f.type==="number" ? Number(form[f.name]) : form[f.name].trim()]));
    try {
      await api("/api/" + slug + (editing ? "/" + encodeURIComponent(editing) : ""),{method:editing?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      setForm(null);returnFocus.current?.focus();
      setNotice(editing?"Đã lưu thay đổi.":"Đã thêm dữ liệu mới.");
      try {await load();} catch {setNotice("Đã lưu thành công, nhưng chưa tải lại được danh sách. Hãy bấm Làm mới.");}
    } catch(e) {setFormError(e instanceof Error ? e.message : "Không thể lưu.");}
    finally {setSaving(false);}
  }
  async function toggle(row: Row) {
    const next = !row.trangThai;
    if (!window.confirm((next?"Mở lại":"Ngừng hoạt động") + " " + row[catalog.key] + "? Dữ liệu cũ vẫn được giữ.")) return;
    setSaving(true);setNotice("");
    try {
      await api("/api/"+slug+"/"+encodeURIComponent(String(row[catalog.key]))+"/trang-thai",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({trangThai:next})});
      setNotice("Đã cập nhật trạng thái.");
      try {await load();} catch {setNotice("Đã cập nhật, nhưng chưa tải lại được danh sách. Hãy bấm Làm mới.");}
    } catch(e) {setError(e instanceof Error?e.message:"Không thể cập nhật.");}
    finally{setSaving(false);}
  }
  const normalized = query.trim().toLocaleLowerCase("vi");
  const filtered = rows.filter(row=>(filter==="all" || Boolean(row.trangThai)===(filter==="active")) && catalog.fields.some(f=>String(row[f.name]??"").toLocaleLowerCase("vi").includes(normalized)));
  const pages=Math.max(1,Math.ceil(filtered.length/10));
  const current=Math.min(page,pages);
  const visible=filtered.slice((current-1)*10,current*10);
  return <>
    <div className="page-heading"><div><p className="eyebrow">DANH MỤC</p><h1>Quản lý {catalog.title.toLocaleLowerCase("vi")}</h1><p>Tra cứu, cập nhật và chuẩn bị dữ liệu giảng dạy.</p></div><button className="button primary" onClick={()=>openForm()} disabled={saving}>Thêm {catalog.title.toLocaleLowerCase("vi")}</button></div>
    {notice && <div className="notice success" role="status">{notice}</div>}
    {error && <div className="notice error" role="alert">{error}</div>}
    <section className="panel list-panel">
      <div className="list-heading"><h2>Danh sách {catalog.title.toLocaleLowerCase("vi")} <span className="count">{rows.length}</span></h2><button className="button secondary" disabled={loading||saving} onClick={refresh}>Làm mới</button></div>
      <div className="toolbar"><label className="search-label"><span>Tìm kiếm</span><input placeholder="Nhập mã hoặc tên để tìm..." value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}} /></label>{catalog.status && <label><span>Trạng thái</span><select value={filter} onChange={e=>{setFilter(e.target.value);setPage(1);}}><option value="all">Tất cả trạng thái</option><option value="active">Đang hoạt động</option><option value="inactive">Ngừng hoạt động</option></select></label>}</div>
      {loading?<div className="empty" role="status">Đang tải dữ liệu...</div>:!visible.length?<div className="empty"><h3>{rows.length?"Không có kết quả phù hợp":"Chưa có dữ liệu"}</h3><p>{rows.length?"Thử thay đổi từ khóa hoặc bộ lọc.":"Bấm nút Thêm để tạo dữ liệu đầu tiên."}</p></div>:<div className="table-wrap"><table><thead><tr>{catalog.fields.map(f=><th scope="col" key={f.name}>{f.label}</th>)}{catalog.status&&<th scope="col">Trạng thái</th>}<th scope="col">Thao tác</th></tr></thead><tbody>{visible.map(row=><tr key={String(row[catalog.key])}>{catalog.fields.map(f=><td key={f.name}>{labelValue(f,row[f.name])}</td>)}{catalog.status&&<td><span className={row.trangThai?"badge enabled":"badge"}>{row.trangThai?"Đang hoạt động":"Ngừng hoạt động"}</span></td>}<td><div className="row-actions"><button className="text-button" disabled={saving} onClick={()=>openForm(row)}>Sửa</button>{catalog.status&&<button className="text-button neutral" disabled={saving} onClick={()=>toggle(row)}>{row.trangThai?"Ngừng":"Mở lại"}</button>}</div></td></tr>)}</tbody></table></div>}
      <div className="pagination"><span>{filtered.length} kết quả · Trang {current}/{pages}</span><div><button className="button secondary" disabled={current<=1} onClick={()=>setPage(current-1)}>Trước</button><button className="button secondary" disabled={current>=pages} onClick={()=>setPage(current+1)}>Sau</button></div></div>
    </section>
    {form && <div className="modal-backdrop"><div ref={modalRef} role="dialog" aria-modal="true" aria-labelledby="form-title" className="modal"><div className="modal-heading"><h2 id="form-title">{editing?"Chỉnh sửa":"Thêm"} {catalog.title.toLocaleLowerCase("vi")}</h2><button className="text-button neutral" onClick={closeForm} disabled={saving}>Đóng</button></div><form onSubmit={submit}><p className="muted form-intro">Các trường đều bắt buộc. {editing?"Mã được giữ nguyên để bảo toàn liên kết dữ liệu.":""}</p><div className="form-grid">{catalog.fields.map(f=><label key={f.name} className={catalog.fields.length===2?"full-width":""}><span>{f.label}</span>{f.type==="select"||f.type==="khoa"?<select required disabled={saving} value={form[f.name]} onChange={e=>setForm({...form,[f.name]:e.target.value})}><option value="">Chọn {f.label.toLocaleLowerCase("vi")}</option>{f.type==="khoa"?khoa.filter(k=>k.trangThai||k.maKhoa===form[f.name]).map(k=><option key={String(k.maKhoa)} value={String(k.maKhoa)}>{String(k.tenKhoa)} ({String(k.maKhoa)}){!k.trangThai?" — đã ngừng":""}</option>):f.choices?.map(v=><option key={v} value={v}>{choiceLabels[v]||v}</option>)}</select>:<input required disabled={saving||(editing!==null&&f.name===catalog.key)} type={f.type==="number"?"number":f.type==="datetime"?"datetime-local":f.type==="date"?"date":"text"} value={form[f.name]} maxLength={f.length} min={f.min} max={f.max} step={f.type==="number"?(f.integer?1:0.01):undefined} pattern={f.type==="code"?"[A-Za-z0-9_-]+":f.type==="year"?"[0-9]{4}-[0-9]{4}":undefined} placeholder={f.type==="year"?"2026-2027":f.type==="code"?"Mã không dấu":undefined} onChange={e=>setForm({...form,[f.name]:e.target.value})}/>}{f.name==="tyLeQuaTrinh"&&<small>Nhập 0.40 tương ứng 40%. Tổng hai tỷ lệ bằng 1.</small>}</label>)}</div>{needsKhoa&&!khoa.some(k=>k.trangThai)&&<p className="notice error">Cần có khoa đang hoạt động trước khi thêm môn học.</p>}{formError&&<p role="alert" className="notice error">{formError}</p>}<div className="form-actions"><button className="button secondary" type="button" disabled={saving} onClick={closeForm}>Hủy</button><button className="button primary" type="submit" disabled={saving}>{saving?"Đang lưu...":"Lưu dữ liệu"}</button></div></form></div></div>}
  </>;
}

