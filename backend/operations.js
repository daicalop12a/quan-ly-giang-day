const express=require('express');
const bcrypt=require('bcryptjs');
const {validPassword}=require('./auth');
const policies={
 'tai-khoan':{list:['QTV'],actions:{sua:['QTV'],'trang-thai':['QTV'],'dat-lai-mat-khau':['QTV']}},
 'ca-nhan':{list:['QTV','CANBO','GIANGVIEN','SINHVIEN'],actions:{sua:['QTV','CANBO','GIANGVIEN','SINHVIEN']}},
 'lich-hoc':{list:['CANBO','GIANGVIEN','SINHVIEN'],actions:{'xep-lich':['CANBO'],'dieu-chinh':['CANBO']}},
 'dang-ky-hoc':{list:['SINHVIEN'],actions:{'dang-ky':['SINHVIEN'],'huy':['SINHVIEN']}},
 'diem-danh':{list:['CANBO','GIANGVIEN','SINHVIEN'],actions:{'luu':['GIANGVIEN']}},
 'bang-diem':{list:['CANBO','GIANGVIEN','SINHVIEN'],actions:{'nhap':['GIANGVIEN'],'khoa':['GIANGVIEN'],'sua':['CANBO']}},
 'danh-gia':{list:['CANBO','GIANGVIEN','SINHVIEN'],actions:{'gui':['SINHVIEN']}},
 'hoat-dong':{list:['CANBO','GIANGVIEN','SINHVIEN'],actions:{'tao':['CANBO'],'sua':['CANBO'],'trang-thai':['CANBO'],'dang-ky':['GIANGVIEN','SINHVIEN'],'huy':['GIANGVIEN','SINHVIEN'],'duyet':['CANBO'],'diem-danh':['CANBO']}},
 'bao-cao':{list:['CANBO'],actions:{}},
};
// Fixed procedure names; no object or SQL name is taken from request data.
const procedures={
 'tai-khoan':'TaiKhoan','ca-nhan':'CaNhan',
 'lich-hoc':'LichHoc','dang-ky-hoc':'DangKyHoc','diem-danh':'DiemDanh','bang-diem':'BangDiem','danh-gia':'DanhGia','hoat-dong':'HoatDong','bao-cao':'BaoCao'
};
function validatePayload(value){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Object.assign(new Error('Dữ liệu không hợp lệ.'),{status:400});
 for(const name of ['maLopHocPhan','maHocKy','maPhong'])if(value[name]!==undefined&&(typeof value[name]!=='string'||!new RegExp(`^[A-Za-z0-9_-]{1,${name==='maLopHocPhan'?20:10}}$`).test(value[name])))throw Object.assign(new Error('Mã lớp, phòng hoặc học kỳ không hợp lệ.'),{status:400});
 if(value.items!==undefined&&(!Array.isArray(value.items)||value.items.length<1||value.items.length>500))throw Object.assign(new Error('Danh sách cần từ 1 đến 500 dòng.'),{status:400});
 const invalid=()=>{throw Object.assign(new Error('Giá trị nhập không hợp lệ.'),{status:400});};
 const check=row=>{
  if(!row||typeof row!=='object'||Array.isArray(row))invalid();
  for(const k of ['maBuoiHoc','maHoatDong','maNguoiDung','maDangKy','maSinhVien','tietBatDau','soTiet','thu','diemNoiDung','diemPhuongPhap','diemTuongTac','diemCongBang'])if(row[k]!==undefined&&(!Number.isInteger(row[k])||row[k]<1||row[k]>2147483647))invalid();
  for(const k of ['diemQuaTrinh','diemCuoiKy'])if(row[k]!==undefined&&row[k]!==null&&(typeof row[k]!=='number'||!Number.isFinite(row[k])||row[k]<0||row[k]>10||Math.abs(row[k]*10-Math.round(row[k]*10))>1e-8))invalid();
  for(const k of ['canDuyet','chapNhan','coMat','dayBu'])if(row[k]!==undefined&&typeof row[k]!=='boolean')invalid();
  if(row.phienBanHex!==undefined&&(typeof row.phienBanHex!=='string'||!/^0x[0-9a-fA-F]{16}$/.test(row.phienBanHex)))invalid();
  if(row.vaiTro!==undefined&&!['QTV','CANBO','GIANGVIEN','SINHVIEN'].includes(row.vaiTro))invalid();
 };
 // URL query identifiers arrive as strings; parse them only in the GET handler.
 check(value);if(value.items)value.items.forEach(check);
 const result={...value};
 for(const name of ['batDau','ketThuc','hanDangKy'])if(typeof result[name]==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(result[name]))result[name]+=':00';
 return JSON.stringify(result);
}
async function withDeadlockRetry(run){
 for(let attempt=0;attempt<3;attempt++){
  try{return await run();}catch(e){
   if((e.number??e.originalError?.info?.number)!==1205)throw e;
   if(attempt===2)throw Object.assign(new Error('Dữ liệu đang bận, vui lòng thử lại.'),{status:503});
   await new Promise(resolve=>setTimeout(resolve,30*(attempt+1)));
  }
 }
}
function createOperationRouter({sql,pool},auth){
 const router=express.Router();router.use(auth.requireAuth);
 for(const [module,policy] of Object.entries(policies)){
  router.get('/'+module,auth.requireRole(...policy.list),async(req,res,next)=>{
   try{
    const query={};for(const k of ['maLopHocPhan','maHocKy','maPhong','maBuoiHoc','maHoatDong'])if(req.query[k]!==undefined){if(typeof req.query[k]!=='string')throw Object.assign(new Error('Bộ lọc không hợp lệ.'),{status:400});query[k]=['maBuoiHoc','maHoatDong'].includes(k)?Number(req.query[k]):req.query[k];}
    const result=await pool.request().input('maNguoiThucHien',sql.Int,req.user.maNguoiDung).input('duLieu',sql.NVarChar(sql.MAX),validatePayload(query)).execute('dbo.usp_Xem'+procedures[module]);
    res.json({success:true,data:result.recordsets});
   }catch(e){next(e);}
  });
  for(const [action,roles]of Object.entries(policy.actions))router.post('/'+module+'/'+action,auth.requireRole(...roles),async(req,res,next)=>{
   try{
    let payload=validatePayload(req.body);
    if(module==='tai-khoan'&&action==='dat-lai-mat-khau'){
     if(!validPassword(req.body.matKhau))throw Object.assign(new Error('Mật khẩu cần ít nhất 8 ký tự, tối đa 72 byte UTF-8.'),{status:400});
     payload=JSON.stringify({maNguoiDung:req.body.maNguoiDung,matKhauHash:await bcrypt.hash(req.body.matKhau,12)});
    }
    const result=await withDeadlockRetry(()=>pool.request().input('maNguoiThucHien',sql.Int,req.user.maNguoiDung).input('thaoTac',sql.VarChar(30),action).input('duLieu',sql.NVarChar(sql.MAX),payload).execute('dbo.usp_Ghi'+procedures[module]));
    res.json({success:true,message:'Đã lưu.',data:result.recordsets||[]});
   }catch(e){next(e);}
  });
 }
 return router;
}
module.exports={createOperationRouter,validatePayload,policies,withDeadlockRetry};
