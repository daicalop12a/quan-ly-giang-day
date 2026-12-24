const bcrypt = require('bcryptjs');
const { randomBytes } = require('node:crypto');
const { createApp } = require('../app');
const {classStore}=require('./class-store');
async function fixture(t, options = {}) {
  const password = 'Test-password-2026!';
  const hash = await bcrypt.hash(password,4);
  const roles = ['QTV','CANBO','GIANGVIEN','SINHVIEN'];
  const users = roles.map((role,index)=>({maNguoiDung:index+1,tenDangNhap:role.toLowerCase(),hoTen:role,vaiTro:role,matKhauHash:hash,trangThai:true,maHoSo:null}));
  users.push({...users[1],maNguoiDung:5,tenDangNhap:'locked',trangThai:false});
  const calls=[];const state={sqlError:null,accountError:null};
  const runClassProcedure=classStore(users,state);
  const sql={Int:'int',Bit:'bit',VarChar:n=>'varchar'+n,NVarChar:n=>'nvarchar'+n,Decimal:()=> 'decimal'};
  const pool={request(){const params={};return {input(name,type,value){params[name]=value;return this;},async execute(name){
    calls.push({name,params});
    if(name==='dbo.usp_LayTaiKhoanDangNhap') return {recordset:users.filter(u=>u.tenDangNhap===params.tenDangNhap)};
    if(name==='dbo.usp_LayNguoiDungHienTai') return {recordset:users.filter(u=>u.maNguoiDung===params.maNguoiDung)};
    if(name==='dbo.usp_DoiMatKhau') {
      const user=users.find(u=>u.maNguoiDung===params.maNguoiDung&&u.trangThai&&u.matKhauHash===params.matKhauHashCu);
      if(!user)throw {number:50043};
      user.matKhauHash=params.matKhauHashMoi;return {recordset:[]};
    }
    if(name==='dbo.usp_LayKhoaTaoTaiKhoan') return {recordset:[{maKhoa:'CNTT',tenKhoa:'Công nghệ thông tin'}]};
    if(name==='dbo.usp_LayDanhSachNguoiDung') {
      const filtered=users.filter(u=>(!params.vaiTro||u.vaiTro===params.vaiTro)&&(!params.tuKhoa||[u.tenDangNhap,u.hoTen,u.email,u.maHoSo].some(v=>String(v||'').includes(params.tuKhoa))));
      return {recordsets:[[{tongSo:filtered.length}],filtered.slice((params.trang-1)*params.kichThuocTrang,params.trang*params.kichThuocTrang)]};
    }
    if(name==='dbo.usp_TaoTaiKhoan') {
      if(state.accountError)throw state.accountError;
      if(users.some(u=>u.tenDangNhap===params.tenDangNhap||u.email&&u.email===params.email||u.maHoSo&&u.maHoSo===params.maHoSo))throw {number:50071};
      const id=Math.max(...users.map(u=>u.maNguoiDung))+1;
      users.push({...params,maNguoiDung:id,trangThai:true});
      return {recordset:[{maNguoiDung:id}]};
    }
    if(/^dbo\.usp_(Xem|Ghi)/.test(name)){if(state.operationError)throw state.operationError;return {recordsets:state.operationResult||[[],[]]};}
    const classResult=runClassProcedure(name,params);if(classResult)return classResult;
    if(state.sqlError)throw state.sqlError;
    return {recordset:[{maKhoa:'CNTT',tenKhoa:'Công nghệ thông tin',trangThai:true}]};
  }};}};
  const config={secret:randomBytes(32).toString('hex'),origin:'http://localhost:3000',production:false,expiresIn:'2h',...options};
  const app=createApp({sql,pool},config);
  const server=app.listen(options.listenPort ?? 0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base='http://127.0.0.1:'+server.address().port;
  async function request(path,method='GET',body, cookie, extraHeaders={}) {
    return fetch(base+path,{method,headers:{'Content-Type':'application/json','X-Requested-With':'QuanLyGiangDay',Origin:config.origin,...(cookie?{Cookie:cookie}:{}),...extraHeaders},...(body===undefined?{}:{body:JSON.stringify(body)})});
  }
  async function login(name='canbo',pass=password) {
    const response=await request('/api/v1/auth/login','POST',{tenDangNhap:name,matKhau:pass});
    const cookie=response.headers.get('set-cookie')?.split(';')[0];
    return {response,cookie};
  }
  return {request,login,users,calls,state,password,config,pool,sql,base};
}
module.exports={fixture};
