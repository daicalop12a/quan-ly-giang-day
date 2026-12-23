const express = require('express');
const {listParams} = require('./accounts');
const STATES = ['MOI_TAO','MO_DANG_KY','DANG_HOC','KET_THUC','HUY'];
const bad = message => Object.assign(new Error(message),{status:400});
function code(value,max,label) {
  if(typeof value!=='string' || !new RegExp(`^[A-Za-z0-9_-]{1,${max}}$`).test(value.trim())) throw bad(`${label} chỉ gồm chữ không dấu, số, _ hoặc -, tối đa ${max} ký tự.`);
  return value.trim().toUpperCase();
}
function teacher(value) {
  if(value === null) return null;
  if(!Number.isInteger(value) || value<1 || value>2147483647) throw bad('Giảng viên không hợp lệ.');
  return value;
}
function validateClass(body,id) {
  if(!body || typeof body!=='object' || Array.isArray(body)) throw bad('Thông tin lớp không hợp lệ.');
  const result={maLopHocPhan:code(id ?? body.maLopHocPhan,20,'Mã lớp'),maMonHoc:code(body.maMonHoc,10,'Mã môn'),maHocKy:code(body.maHocKy,10,'Mã học kỳ'),siSoToiDa:body.siSoToiDa};
  if(id && body.maLopHocPhan!==undefined && result.maLopHocPhan!==code(body.maLopHocPhan,20,'Mã lớp')) throw bad('Không được đổi mã lớp.');
  if(!Number.isInteger(result.siSoToiDa) || result.siSoToiDa<1 || result.siSoToiDa>32767) throw bad('Sĩ số tối đa phải là số nguyên từ 1 đến 32767.');
  if(!id) result.maGiangVien=teacher(body.maGiangVien ?? null);
  return result;
}
function classFilters(query) {
  // Reuse paging checks; role is not a supported class filter.
  const paging=listParams({tuKhoa:query.tuKhoa,trang:query.trang,kichThuocTrang:query.kichThuocTrang});
  if(query.trangThai!==undefined && (typeof query.trangThai!=='string'||query.trangThai && !STATES.includes(query.trangThai))) throw bad('Trạng thái lớp không hợp lệ.');
  return {...paging,maHocKy:query.maHocKy ? code(query.maHocKy,10,'Học kỳ') : null,trangThai:query.trangThai || null};
}
function createClassRouter({sql,pool},auth) {
  const router=express.Router();
  router.use(auth.requireAuth,auth.requireRole('CANBO','GIANGVIEN'));
  const requestFor=req=>pool.request().input('maNguoiThucHien',sql.Int,req.user.maNguoiDung);
  router.get('/lua-chon',auth.requireRole('CANBO'),async(req,res,next)=>{
    try{const r=await requestFor(req).execute('dbo.usp_LayLuaChonLopHocPhan');res.json({success:true,data:{monHoc:r.recordsets[0],hocKy:r.recordsets[1],giangVien:r.recordsets[2]}});}catch(e){next(e);}
  });
  router.get('/',async(req,res,next)=>{
    try{
      const v=classFilters(req.query),r=await requestFor(req).input('tuKhoa',sql.NVarChar(100),v.tuKhoa).input('maHocKy',sql.NVarChar(4000),v.maHocKy).input('trangThai',sql.VarChar(20),v.trangThai).input('trang',sql.Int,v.trang).input('kichThuocTrang',sql.Int,v.kichThuocTrang).execute('dbo.usp_LayDanhSachLopHocPhan');
      res.json({success:true,data:{items:r.recordsets[1],total:Number(r.recordsets[0]?.[0]?.tongSo||0),page:v.trang,pageSize:v.kichThuocTrang}});
    }catch(e){next(e);}
  });
  for(const method of ['post','put']) router[method](method==='post'?'/':'/:ma',auth.requireRole('CANBO'),async(req,res,next)=>{
    try{
      const values=validateClass(req.body,method==='put'?req.params.ma:undefined),request=requestFor(req);
      for(const [key,value] of Object.entries(values)) request.input(key,['siSoToiDa','maGiangVien'].includes(key)?sql.Int:sql.NVarChar(4000),value);
      await request.execute(method==='post'?'dbo.usp_TaoLopHocPhan':'dbo.usp_SuaLopHocPhan');
      res.status(method==='post'?201:200).json({success:true,message:method==='post'?'Đã tạo lớp học phần.':'Đã cập nhật lớp học phần.'});
    }catch(e){next(e);}
  });
  router.patch('/:ma/phan-cong',auth.requireRole('CANBO'),async(req,res,next)=>{
    try{
      const ma=code(req.params.ma,20,'Mã lớp'),gv=teacher(req.body?.maGiangVien);
      await requestFor(req).input('maLopHocPhan',sql.NVarChar(4000),ma).input('maGiangVien',sql.Int,gv).execute('dbo.usp_PhanCongGiangVien');
      res.json({success:true,message:'Đã cập nhật phân công giảng viên.'});
    }catch(e){next(e);}
  });
  router.patch('/:ma/trang-thai',auth.requireRole('CANBO'),async(req,res,next)=>{
    try{
      const ma=code(req.params.ma,20,'Mã lớp');if(!STATES.includes(req.body?.trangThai))throw bad('Trạng thái lớp không hợp lệ.');
      await requestFor(req).input('maLopHocPhan',sql.NVarChar(4000),ma).input('trangThai',sql.NVarChar(4000),req.body.trangThai).execute('dbo.usp_DoiTrangThaiLopHocPhan');
      res.json({success:true,message:'Đã cập nhật trạng thái lớp.'});
    }catch(e){next(e);}
  });
  return router;
}
module.exports={createClassRouter,validateClass,classFilters,STATES};
