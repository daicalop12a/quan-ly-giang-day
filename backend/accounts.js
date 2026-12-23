const express = require('express');
const bcrypt = require('bcryptjs');
const { ROLES, validPassword } = require('./auth');

const accountError = message => Object.assign(new Error(message), { status: 400 });
const isAscii = value => /^[\x20-\x7E]+$/.test(value);
function stringField(body, name, label, max, required = true) {
  const value = body[name];
  if (value == null || value === '') {
    if (required) throw accountError(`${label} không được để trống.`);
    return null;
  }
  if (typeof value !== 'string') throw accountError(`${label} không hợp lệ.`);
  const result = value.trim();
  if (!result) {
    if (required) throw accountError(`${label} không được để trống.`);
    return null;
  }
  if (result.length > max) throw accountError(`${label} tối đa ${max} ký tự.`);
  return result;
}
function validateAccount(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw accountError('Thông tin tài khoản không hợp lệ.');
  const value = {
    tenDangNhap: stringField(body,'tenDangNhap','Tên đăng nhập',50).toLowerCase(),
    hoTen: stringField(body,'hoTen','Họ tên',100),
    email: stringField(body,'email','Email',100).toLowerCase(),
    soDienThoai: stringField(body,'soDienThoai','Số điện thoại',15,false),
    vaiTro: body.vaiTro,
    maHoSo: stringField(body,'maHoSo','Mã hồ sơ',12,false)?.toUpperCase() ?? null,
    maKhoa: stringField(body,'maKhoa','Khoa',10,false)?.toUpperCase() ?? null,
    lopSinhHoat: stringField(body,'lopSinhHoat','Lớp sinh hoạt',20,false),
    namNhapHoc: body.namNhapHoc == null || body.namNhapHoc === '' ? null : body.namNhapHoc,
    hocVi: stringField(body,'hocVi','Học vị',50,false),
    chuyenMon: stringField(body,'chuyenMon','Chuyên môn',100,false),
  };
  if (!/^[a-z0-9_.-]{3,50}$/.test(value.tenDangNhap)) throw accountError('Tên đăng nhập gồm 3–50 ký tự: chữ không dấu, số, dấu _, . hoặc -.');
  if (!isAscii(value.email) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) throw accountError('Email không hợp lệ.');
  if (value.soDienThoai && !/^\+?[0-9 ()-]{7,15}$/.test(value.soDienThoai)) throw accountError('Số điện thoại không hợp lệ.');
  if (!ROLES.includes(value.vaiTro)) throw accountError('Vai trò không hợp lệ.');
  if (!validPassword(body.matKhau)) throw accountError('Mật khẩu cần ít nhất 8 ký tự và không quá 72 byte UTF-8.');
  if (['GIANGVIEN','SINHVIEN'].includes(value.vaiTro)) {
    if (!value.maHoSo || !/^[A-Z0-9_-]{1,12}$/.test(value.maHoSo)) throw accountError('Mã hồ sơ gồm 1–12 ký tự: chữ không dấu, số, _ hoặc -.');
    if (!value.maKhoa || !/^[A-Z0-9_-]{1,10}$/.test(value.maKhoa)) throw accountError('Vui lòng chọn khoa cho giảng viên hoặc sinh viên.');
    if (value.vaiTro === 'SINHVIEN') {
      if (!value.lopSinhHoat || !isAscii(value.lopSinhHoat)) throw accountError('Sinh viên cần lớp sinh hoạt, tối đa 20 ký tự không dấu.');
      if (!Number.isInteger(value.namNhapHoc) || value.namNhapHoc < 1900 || value.namNhapHoc > 9999) throw accountError('Năm nhập học phải là số nguyên từ 1900 đến 9999.');
      if (value.hocVi || value.chuyenMon) throw accountError('Học vị và chuyên môn chỉ áp dụng cho giảng viên.');
    } else if (value.lopSinhHoat || value.namNhapHoc !== null) throw accountError('Lớp sinh hoạt và năm nhập học chỉ áp dụng cho sinh viên.');
  } else if (['maHoSo','maKhoa','lopSinhHoat','namNhapHoc','hocVi','chuyenMon'].some(key => value[key] !== null)) {
    throw accountError('Cán bộ và quản trị viên không sử dụng các trường hồ sơ giảng viên/sinh viên.');
  }
  return value;
}
function listParams(query) {
  const text = query.tuKhoa ?? '';
  const role = query.vaiTro ?? '';
  if (typeof text !== 'string' || text.length > 100 || typeof role !== 'string' || (role && !ROLES.includes(role))) throw accountError('Bộ lọc tài khoản không hợp lệ.');
  const page = query.trang ?? '1';
  const size = query.kichThuocTrang ?? '10';
  if (typeof page !== 'string' || !/^\d+$/.test(page) || Number(page) < 1 || Number(page) > 1000000 || typeof size !== 'string' || !/^\d+$/.test(size) || Number(size) < 1 || Number(size) > 50) throw accountError('Tham số phân trang không hợp lệ.');
  return {tuKhoa:text.trim(),vaiTro:role || null,trang:Number(page),kichThuocTrang:Number(size)};
}
const PUBLIC_FIELDS = ['maNguoiDung','tenDangNhap','hoTen','email','soDienThoai','vaiTro','maHoSo','maKhoa','tenKhoa','lopSinhHoat','namNhapHoc','hocVi','chuyenMon','trangThai','ngayTao'];
function createAccountRouter({sql,pool}, auth) {
  const router = express.Router();
  router.use(auth.requireAuth,auth.requireRole('QTV'));
  router.get('/khoa',async(req,res,next)=>{
    try {
      const result=await pool.request().input('maNguoiThucHien',sql.Int,req.user.maNguoiDung).execute('dbo.usp_LayKhoaTaoTaiKhoan');
      res.json({success:true,data:result.recordset.map(row=>({maKhoa:row.maKhoa,tenKhoa:row.tenKhoa}))});
    } catch(error){next(error);}
  });
  router.get('/',async(req,res,next)=>{
    try {
      const params=listParams(req.query);
      const result=await pool.request().input('maNguoiThucHien',sql.Int,req.user.maNguoiDung).input('tuKhoa',sql.NVarChar(100),params.tuKhoa).input('vaiTro',sql.VarChar(20),params.vaiTro).input('trang',sql.Int,params.trang).input('kichThuocTrang',sql.Int,params.kichThuocTrang).execute('dbo.usp_LayDanhSachNguoiDung');
      res.json({success:true,data:{items:(result.recordsets[1] || []).map(row=>Object.fromEntries(PUBLIC_FIELDS.map(key=>[key,row[key] ?? null]))),total:Number(result.recordsets[0]?.[0]?.tongSo || 0),page:params.trang,pageSize:params.kichThuocTrang}});
    } catch(error){next(error);}
  });
  router.post('/',async(req,res,next)=>{
    try {
      const value=validateAccount(req.body);
      const hash=await bcrypt.hash(req.body.matKhau,12);
      const request=pool.request().input('maNguoiThucHien',sql.Int,req.user.maNguoiDung).input('matKhauHash',sql.VarChar(255),hash);
      for(const [name,field] of Object.entries(value)) request.input(name,name==='namNhapHoc'?sql.Int:sql.NVarChar(4000),field);
      const result=await request.execute('dbo.usp_TaoTaiKhoan');
      res.status(201).json({success:true,data:{maNguoiDung:result.recordset[0].maNguoiDung,tenDangNhap:value.tenDangNhap,vaiTro:value.vaiTro},message:'Đã tạo tài khoản. Người dùng có thể đăng nhập ngay.'});
    } catch(error){next(error);}
  });
  return router;
}
module.exports={createAccountRouter,validateAccount,listParams};
