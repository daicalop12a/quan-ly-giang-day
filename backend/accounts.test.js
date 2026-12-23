const {test}=require('node:test');
const assert=require('node:assert/strict');
const bcrypt=require('bcryptjs');
const {validateAccount,listParams}=require('./accounts');
const {fixture}=require('./testing/helpers');
const base={tenDangNhap:'new_user',hoTen:'Nguyễn Văn An',email:'an@example.invalid',vaiTro:'CANBO',matKhau:'New-password-2026!'};
const student={...base,vaiTro:'SINHVIEN',maHoSo:'SV001',maKhoa:'CNTT',lopSinhHoat:'23DTH',namNhapHoc:2026};
const teacher={...base,vaiTro:'GIANGVIEN',maHoSo:'GV001',maKhoa:'CNTT',hocVi:'Thạc sĩ',chuyenMon:'Cơ sở dữ liệu'};

test('Kiểm tra hồ sơ đúng bốn vai trò và chuẩn hóa chuỗi',()=>{
  assert.equal(validateAccount({...base,tenDangNhap:' New_User ',email:' AN@example.invalid '}).tenDangNhap,'new_user');
  assert.equal(validateAccount({...base,vaiTro:'QTV'}).maKhoa,null);
  assert.equal(validateAccount(student).namNhapHoc,2026);
  assert.equal(validateAccount(teacher).hocVi,'Thạc sĩ');
  for(const bad of [{...student,maHoSo:''},{...student,maKhoa:''},{...student,lopSinhHoat:''},{...student,namNhapHoc:'2026'},{...student,hocVi:'Tiến sĩ'},{...teacher,namNhapHoc:2026},{...base,maKhoa:'CNTT'},{...base,vaiTro:'ADMIN'},{...base,email:'khong-phai-email'},{...base,tenDangNhap:'ab'},{...base,matKhau:'short'},{...base,matKhau:'á'.repeat(37)}]) assert.throws(()=>validateAccount(bad));
});
test('Phân trang và bộ lọc từ chối tham số không hợp lệ',()=>{
  assert.deepEqual(listParams({}),{tuKhoa:'',vaiTro:null,trang:1,kichThuocTrang:10});
  for(const query of [{trang:'0'},{trang:'1.5'},{kichThuocTrang:'999'},{vaiTro:'ROOT'},{tuKhoa:['A','B']},{trang:{value:1}}]) assert.throws(()=>listParams(query));
});
test('Chỉ QTV được tạo, xem tài khoản và lấy khoa; không mở rộng quyền danh mục',async t=>{
  const f=await fixture(t);
  for(const path of ['/api/v1/nguoi-dung','/api/v1/nguoi-dung/khoa']) assert.equal((await f.request(path)).status,401);
  for(const name of ['canbo','giangvien','sinhvien']){
    const {cookie}=await f.login(name);
    assert.equal((await f.request('/api/v1/nguoi-dung','POST',base,cookie)).status,403);
    assert.equal((await f.request('/api/v1/nguoi-dung','GET',undefined,cookie)).status,403);
    assert.equal((await f.request('/api/v1/nguoi-dung/khoa','GET',undefined,cookie)).status,403);
  }
  assert.equal(f.calls.filter(c=>c.name==='dbo.usp_TaoTaiKhoan').length,0);
  const {cookie}=await f.login('qtv');
  assert.equal((await f.request('/api/khoa','GET',undefined,cookie)).status,403);
  assert.equal((await f.request('/api/v1/nguoi-dung/khoa','GET',undefined,cookie)).status,200);
});
test('QTV tạo tài khoản: mật khẩu băm, actor lấy từ phiên; tài khoản mới đăng nhập được',async t=>{
  const f=await fixture(t);const {cookie}=await f.login('qtv');
  for(const [index,profile] of [base,{...base,vaiTro:'QTV'},teacher,student].entries()){
    const body={...profile,tenDangNhap:'create_'+index,email:'create'+index+'@example.invalid',maNguoiThucHien:999,matKhauHash:'DO_NOT_TRUST',trangThai:false};
    const response=await f.request('/api/v1/nguoi-dung','POST',body,cookie);
    assert.equal(response.status,201);const result=await response.json();
    assert.equal('matKhau' in result.data,false);assert.equal('matKhauHash' in result.data,false);
    const call=f.calls.findLast(c=>c.name==='dbo.usp_TaoTaiKhoan');
    assert.equal(call.params.maNguoiThucHien,1);assert.equal('matKhau' in call.params,false);
    assert.notEqual(call.params.matKhauHash,body.matKhau);assert.equal(await bcrypt.compare(body.matKhau,call.params.matKhauHash),true);
    const login=await f.login(body.tenDangNhap,body.matKhau);assert.equal(login.response.status,200);
    assert.equal((await login.response.json()).data.vaiTro,body.vaiTro);
  }
});
test('Danh sách không lộ hash; phân trang và lọc vai trò chạy ở SQL',async t=>{
  const f=await fixture(t);const {cookie}=await f.login('qtv');
  const response=await f.request('/api/v1/nguoi-dung?vaiTro=SINHVIEN&trang=1&kichThuocTrang=1','GET',undefined,cookie);
  assert.equal(response.status,200);const data=(await response.json()).data;
  assert.equal(data.total,1);assert.equal(data.items.length,1);assert.equal(data.items[0].vaiTro,'SINHVIEN');
  assert.equal('matKhauHash' in data.items[0],false);
  const call=f.calls.findLast(c=>c.name==='dbo.usp_LayDanhSachNguoiDung');assert.equal(call.params.maNguoiThucHien,1);assert.equal(call.params.kichThuocTrang,1);
  assert.equal((await f.request('/api/v1/nguoi-dung?trang=0','GET',undefined,cookie)).status,400);
});
test('Dữ liệu sai không gọi procedure tạo; trùng và khoa ngừng hoạt động được báo rõ',async t=>{
  const f=await fixture(t);const {cookie}=await f.login('qtv');
  assert.equal((await f.request('/api/v1/nguoi-dung','POST',{...student,maKhoa:null},cookie)).status,400);
  assert.equal(f.calls.filter(c=>c.name==='dbo.usp_TaoTaiKhoan').length,0);
  assert.equal((await f.request('/api/v1/nguoi-dung','POST',base,cookie)).status,201);
  assert.equal((await f.request('/api/v1/nguoi-dung','POST',base,cookie)).status,409);
  f.state.accountError={number:50073,message:'Khoa đã ngừng hoạt động.'};
  assert.equal((await f.request('/api/v1/nguoi-dung','POST',teacher,cookie)).status,400);
  f.state.accountError={number:50072};
  assert.equal((await f.request('/api/v1/nguoi-dung','POST',teacher,cookie)).status,403);
});
