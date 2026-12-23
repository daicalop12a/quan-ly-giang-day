// Fake stored procedures for HTTP integration tests; not a substitute for SQL tests.
function classStore(users,state){
 const classes=state.classes=[];
 const choices={monHoc:[{maMonHoc:'CSDL',tenMonHoc:'Cơ sở dữ liệu',trangThai:true,khoaHoatDong:true}],hocKy:[{maHocKy:'HK1',tenHocKy:'Học kỳ 1',namHoc:'2026-2027'}],giangVien:()=>users.filter(u=>u.vaiTro==='GIANGVIEN'&&u.trangThai).map(u=>({maNguoiDung:u.maNguoiDung,hoTen:u.hoTen,maHoSo:u.maHoSo}))};
 return function(name,p){
  if(!['dbo.usp_LayLuaChonLopHocPhan','dbo.usp_LayDanhSachLopHocPhan','dbo.usp_TaoLopHocPhan','dbo.usp_SuaLopHocPhan','dbo.usp_PhanCongGiangVien','dbo.usp_DoiTrangThaiLopHocPhan'].includes(name))return null;
  if(state.classError)throw state.classError;
  const actor=users.find(u=>u.maNguoiDung===p.maNguoiThucHien);
  if(name==='dbo.usp_LayLuaChonLopHocPhan')return {recordsets:[choices.monHoc,choices.hocKy,choices.giangVien()]};
  if(name==='dbo.usp_LayDanhSachLopHocPhan'){
   const rows=classes.filter(c=>(actor.vaiTro==='CANBO'||c.maGiangVien===actor.maNguoiDung)&&(!p.maHocKy||c.maHocKy===p.maHocKy)&&(!p.trangThai||c.trangThai===p.trangThai)&&(!p.tuKhoa||[c.maLopHocPhan,c.tenMonHoc,c.tenGiangVien].some(v=>String(v||'').toLowerCase().includes(p.tuKhoa.toLowerCase()))));
   return {recordsets:[[{tongSo:rows.length}],rows.slice((p.trang-1)*p.kichThuocTrang,p.trang*p.kichThuocTrang)]};
  }
  if(name==='dbo.usp_TaoLopHocPhan'){
   if(classes.some(c=>c.maLopHocPhan===p.maLopHocPhan))throw {number:50027,message:'Mã lớp đã tồn tại.'};
   const gv=users.find(u=>u.maNguoiDung===p.maGiangVien);
   classes.push({...p,tenMonHoc:'Cơ sở dữ liệu',tenHocKy:'Học kỳ 1',namHoc:'2026-2027',trangThai:'MOI_TAO',daKhoaDiem:false,siSoHienTai:0,soBuoiHoc:0,tenGiangVien:gv?.hoTen||null,maHoSoGiangVien:gv?.maHoSo||null,maNguoiPhanCong:gv?actor.maNguoiDung:null,tenNguoiPhanCong:gv?actor.hoTen:null,ngayPhanCong:gv?new Date().toISOString():null});
  }else{
   const row=classes.find(c=>c.maLopHocPhan===p.maLopHocPhan);if(!row)throw {number:50024};
   if(name==='dbo.usp_SuaLopHocPhan')Object.assign(row,{maMonHoc:p.maMonHoc,maHocKy:p.maHocKy,siSoToiDa:p.siSoToiDa});
   if(name==='dbo.usp_DoiTrangThaiLopHocPhan')row.trangThai=p.trangThai;
   if(name==='dbo.usp_PhanCongGiangVien')Object.assign(row,{maGiangVien:p.maGiangVien,tenGiangVien:users.find(u=>u.maNguoiDung===p.maGiangVien)?.hoTen||null});
  }
  return {recordset:[]};
 };
}
module.exports={classStore};
