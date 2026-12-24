// Read-only adapters over existing procedures. The model never supplies SQL or a user ID.
const TOOL_INFO={
 xemLichCuaToi:{roles:['GIANGVIEN','SINHVIEN'],label:'Lịch học / lịch dạy',path:'/nghiep-vu/lich-hoc',description:'Xem lịch của chính người hỏi trong khoảng ngày, tối đa 62 ngày. Không xem lịch của người khác.',properties:{tuNgay:{type:'STRING',description:'Ngày đầu YYYY-MM-DD'},denNgay:{type:'STRING',description:'Ngày cuối YYYY-MM-DD'}},required:['tuNgay','denNgay']},
 xemDiemCuaToi:{roles:['SINHVIEN'],label:'Kết quả học tập',path:'/nghiep-vu/bang-diem',description:'Xem điểm của chính sinh viên, chỉ trả điểm lớp đã khóa. Có thể lọc mã học kỳ.',properties:{maHocKy:{type:'STRING',description:'Mã học kỳ, bỏ trống nếu không biết'}}},
 xemChuyenCanCuaToi:{roles:['SINHVIEN'],label:'Chuyên cần',path:'/nghiep-vu/diem-danh',description:'Tổng hợp điểm danh của chính sinh viên theo các buổi đã đến ngày, không nghỉ; có thể lọc học kỳ. Chú ý cờ giới hạn dữ liệu.',properties:{maHocKy:{type:'STRING'}}},
 xemLopConCho:{roles:['CANBO','SINHVIEN'],label:'Lớp còn chỗ',path:'/nghiep-vu/dang-ky-hoc',description:'Các lớp trạng thái mở đăng ký còn chỗ, lọc theo mã học kỳ/môn nếu biết. Không đăng ký thay người dùng.',properties:{maHocKy:{type:'STRING'},maMonHoc:{type:'STRING'}}},
 xemHoatDongSapDienRa:{roles:['CANBO','GIANGVIEN','SINHVIEN'],label:'Hoạt động sắp diễn ra',path:'/nghiep-vu/hoat-dong',description:'Xem hoạt động sắp bắt đầu, đã công bố và thuộc quyền xem của người hỏi.',properties:{loaiHoatDong:{type:'STRING',enum:['HOI_THAO','NGOAI_KHOA','VAN_NGHE','TINH_NGUYEN','KHAC']}}},
};
function schoolClock(now=new Date()){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(now).map(v=>[v.type,v.value]));
 const today=`${p.year}-${p.month}-${p.day}`,monday=new Date(today+'T00:00:00Z');monday.setUTCDate(monday.getUTCDate()-((monday.getUTCDay()+6)%7));const sunday=new Date(monday);sunday.setUTCDate(sunday.getUTCDate()+6);
 return {today,localTime:today+`T${p.hour}:${p.minute}:${p.second}`,weekStart:monday.toISOString().slice(0,10),weekEnd:sunday.toISOString().slice(0,10)};
}
const invalid=()=>Object.assign(new Error('Tham số tra cứu không hợp lệ.'),{status:400});
function validateArgs(name,args,role){
 const tool=Object.hasOwn(TOOL_INFO,name)?TOOL_INFO[name]:null;if(!tool||!tool.roles.includes(role))throw Object.assign(new Error('Không được dùng hàm tra cứu này.'),{status:403});
 if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!Object.hasOwn(tool.properties,k)))throw invalid();
 const result={};
 for(const[k,v]of Object.entries(args)){
  if(typeof v!=='string')throw invalid();const value=v.trim();if(!value)continue;
  if(k==='maHocKy'||k==='maMonHoc'){if(!/^[A-Za-z0-9_-]{1,10}$/.test(value))throw invalid();result[k]=value.toUpperCase();}
  else if(k==='tuNgay'||k==='denNgay'){if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(Date.parse(value+'T00:00:00Z'))||new Date(value+'T00:00:00Z').toISOString().slice(0,10)!==value)throw invalid();result[k]=value;}
  else if(k==='loaiHoatDong'){if(!tool.properties[k].enum.includes(value))throw invalid();result[k]=value;}
 }
 if(name==='xemLichCuaToi'&&(!result.tuNgay||!result.denNgay||result.tuNgay>result.denNgay||(Date.parse(result.denNgay)-Date.parse(result.tuNgay))/86400000>61))throw invalid();
 return result;
}
function declarations(role){return Object.entries(TOOL_INFO).filter(([,v])=>v.roles.includes(role)).map(([name,v])=>({name,description:v.description,parameters:{type:'OBJECT',properties:v.properties,...(v.required?{required:v.required}:{})}}));}
const dateText=v=>v instanceof Date?(Number.isFinite(v.getTime())?v.toISOString().replace(/Z$/,''):''):String(v??'');
const safeValue=v=>v instanceof Date?dateText(v):typeof v==='string'?v.slice(0,240):typeof v==='number'||typeof v==='boolean'?v:null;
const pick=(row,keys)=>Object.fromEntries(keys.map(k=>[k,safeValue(row[k])]));
const isOn=v=>v===true||v===1;
function createReadTools({sql,pool},user,{signal,now=()=>new Date()}={}){
 const memo=new Map();const clock=schoolClock(now());
 function assertLive(){if(signal?.aborted)throw Object.assign(new Error('Đã dừng tra cứu.'),{name:'AbortError'});}
 async function read(procedure,params={}){
  assertLive();const cacheKey=procedure+JSON.stringify(params);if(memo.has(cacheKey))return memo.get(cacheKey);
  const pending=(async()=>{
   const request=pool.request(),cancel=()=>request.cancel?.();signal?.addEventListener('abort',cancel,{once:true});
   try{
    request.input('maNguoiThucHien',sql.Int,user.maNguoiDung);
    if(procedure==='dbo.usp_LayDanhSachLopHocPhan')request.input('tuKhoa',sql.NVarChar(100),'').input('maHocKy',sql.NVarChar(4000),params.maHocKy||null).input('trangThai',sql.VarChar(20),'MO_DANG_KY').input('trang',sql.Int,params.page||1).input('kichThuocTrang',sql.Int,50);
    else request.input('duLieu',sql.NVarChar(sql.MAX),JSON.stringify(params));
    const result=await request.execute(procedure);assertLive();return result.recordsets||[];
   }finally{signal?.removeEventListener('abort',cancel);}
  })();memo.set(cacheKey,pending);return pending;
 }
 async function ownRegistrations(term){const sets=await read('dbo.usp_XemBangDiem',{});return(sets[0]||[]).filter(r=>r.maSinhVien===user.maNguoiDung&&(!term||r.maHocKy===term));}
 async function run(name,rawArgs){
  const args=validateArgs(name,rawArgs,user.vaiTro);let rows=[],limited=false,scope;
  if(name==='xemLichCuaToi'){
   const sets=await read('dbo.usp_XemLichHoc',{}),mine=user.vaiTro==='SINHVIEN'?new Set((await ownRegistrations()).map(r=>r.maLopHocPhan)):null;
   rows=(sets[0]||[]).filter(r=>dateText(r.ngayHoc).slice(0,10)>=args.tuNgay&&dateText(r.ngayHoc).slice(0,10)<=args.denNgay&&r.trangThaiLop!=='HUY'&&(mine?mine.has(r.maLopHocPhan):r.maGiangVien===user.maNguoiDung)).sort((a,b)=>dateText(a.ngayHoc).localeCompare(dateText(b.ngayHoc))||a.tietBatDau-b.tietBatDau).map(r=>pick(r,['maLopHocPhan','tenMonHoc','ngayHoc','tietBatDau','soTiet','tenPhong','tenGiangVien','trangThai']));scope={tuNgay:args.tuNgay,denNgay:args.denNgay};
  }else if(name==='xemDiemCuaToi'){
   const own=await ownRegistrations(args.maHocKy);rows=own.filter(r=>isOn(r.daKhoaDiem)).map(r=>pick(r,['maLopHocPhan','tenMonHoc','maHocKy','diemQuaTrinh','diemCuoiKy','diemTongKet']));scope={maHocKy:args.maHocKy||null,soLopChuaKhoa:own.filter(r=>!isOn(r.daKhoaDiem)).length,luuY:'Điểm lớp chưa khóa không được công bố.'};
  }else if(name==='xemChuyenCanCuaToi'){
   const regs=await ownRegistrations(args.maHocKy),classes=new Map(regs.map(r=>[r.maLopHocPhan,r.tenMonHoc]));const sets=await read('dbo.usp_XemDiemDanh',{});
   const lessons=(sets[0]||[]).filter(r=>classes.has(r.maLopHocPhan)&&r.trangThai!=='NGHI'&&dateText(r.ngayHoc).slice(0,10)<=clock.today).sort((a,b)=>dateText(b.ngayHoc).localeCompare(dateText(a.ngayHoc))||b.maBuoiHoc-a.maBuoiHoc);
   const selected=lessons.slice(0,60);limited=lessons.length>60;const totals=new Map();
   // Reuse the existing roster procedure, at most 60 lessons and four concurrent reads.
   for(let index=0;index<selected.length;index+=4){assertLive();const batch=selected.slice(index,index+4);const results=await Promise.all(batch.map(r=>read('dbo.usp_XemDiemDanh',{maBuoiHoc:r.maBuoiHoc})));
    batch.forEach((lesson,i)=>{
     const key=lesson.maLopHocPhan;if(!totals.has(key))totals.set(key,{maLopHocPhan:key,tenMonHoc:classes.get(key),buoiDaDenNgay:0,coMat:0,diMuon:0,vang:0,vangCoPhep:0,chuaGhiNhan:0});
     const sum=totals.get(key);sum.buoiDaDenNgay++;const mark=(results[i][1]||[]).find(r=>r.maSinhVien===user.maNguoiDung&&r.maBuoiHoc===lesson.maBuoiHoc);
     const field={CO_MAT:'coMat',DI_MUON:'diMuon',VANG:'vang',VANG_CO_PHEP:'vangCoPhep'}[mark?.trangThai];sum[field||'chuaGhiNhan']++;
    });
   }
   rows=[...totals.values()];scope={maHocKy:args.maHocKy||null,tongBuoiTimThay:lessons.length,buoiDaTongHop:selected.length,luuY:limited?'Chỉ tổng hợp 60 buổi gần nhất; không được coi đây là toàn bộ học kỳ.':'Chỉ tính các buổi đã đến ngày học và không báo nghỉ.'};
  }else if(name==='xemLopConCho'){
   let all=[];
   if(user.vaiTro==='SINHVIEN')all=(await read('dbo.usp_XemDangKyHoc',{...(args.maHocKy?{maHocKy:args.maHocKy}:{})}))[0]||[];
   else{
    for(let page=1;page<=3;page++){
     const sets=await read('dbo.usp_LayDanhSachLopHocPhan',{maHocKy:args.maHocKy,page});all.push(...(sets[1]||[]));const total=Number(sets[0]?.[0]?.tongSo||0);limited=total>all.length;if(!limited)break;
    }
   }
   rows=all.filter(r=>r.trangThai==='MO_DANG_KY'&&Number(r.siSoHienTai)<Number(r.siSoToiDa)&&(!args.maHocKy||r.maHocKy===args.maHocKy)&&(!args.maMonHoc||r.maMonHoc===args.maMonHoc)).map(r=>({...pick(r,['maLopHocPhan','maMonHoc','tenMonHoc','maHocKy','tenHocKy','siSoToiDa','siSoHienTai','dangKyTu','dangKyDen']),choConLai:Number(r.siSoToiDa)-Number(r.siSoHienTai)}));
   scope={luuY:'Còn chỗ không đồng nghĩa đủ điều kiện đăng ký; kiểm tra thời gian và trùng lịch trên màn hình Đăng ký học.'};
  }else if(name==='xemHoatDongSapDienRa'){
   const sets=await read('dbo.usp_XemHoatDong',{});rows=(sets[0]||[]).filter(r=>['MO_DANG_KY','DONG_DANG_KY'].includes(r.trangThai)&&dateText(r.batDau)>clock.localTime&&(!args.loaiHoatDong||r.loaiHoatDong===args.loaiHoatDong)&&(user.vaiTro==='CANBO'||['TAT_CA',user.vaiTro].includes(r.doiTuong))).sort((a,b)=>dateText(a.batDau).localeCompare(dateText(b.batDau))).map(r=>pick(r,['tenHoatDong','loaiHoatDong','diaDiem','batDau','ketThuc','hanDangKy','soLuongToiDa','soDaDangKy','doiTuong','canDuyet','trangThai']));
  }
  const count=rows.length;limited=limited||count>50;const data={duLieu:rows.slice(0,50),soDongTraVe:Math.min(count,50),biGioiHan:limited,phamVi:scope||{},thoiDiemTraCuu:clock.localTime};
  return {data,source:{name,label:TOOL_INFO[name].label,path:name==='xemLopConCho'&&user.vaiTro==='CANBO'?'/lop-hoc-phan':TOOL_INFO[name].path,count:data.soDongTraVe,limited}};
 }
 return {run,clock};
}
module.exports={createReadTools,validateArgs,declarations,schoolClock,TOOL_INFO};
