const {test}=require('node:test');
const assert=require('node:assert/strict');
const {fixture}=require('./testing/helpers');
const {createAuth,validPassword}=require('./auth');

test('Bốn vai trò đăng nhập; chỉ cán bộ truy cập danh mục (cả /api và /api/v1)',async t=>{
  const f=await fixture(t);
  for(const name of ['qtv','canbo','giangvien','sinhvien']){
    const {response,cookie}=await f.login(name);
    assert.equal(response.status,200);
    const body=await response.json();assert.equal(body.data.tenDangNhap,name);
    assert.equal('matKhauHash' in body.data,false);assert.equal('token' in body.data,false);
    assert.match(response.headers.get('set-cookie'),/HttpOnly/i);
    assert.match(response.headers.get('set-cookie'),/SameSite=Strict/i);
    assert.match(response.headers.get('cache-control'),/no-store/);
    assert.equal((await f.request('/api/v1/auth/me','GET',undefined,cookie)).status,200);
    for(const path of ['/api/khoa','/api/v1/khoa','/api/phong-hoc','/api/mon-hoc','/api/hoc-ky']) assert.equal((await f.request(path,'GET',undefined,cookie)).status,name==='canbo'?200:403);
  }
});
test('Chưa đăng nhập, cookie không hợp lệ và phiên hết hạn bị từ chối',async t=>{
  const f=await fixture(t,{expiresIn:-1});
  assert.equal((await f.request('/api/khoa')).status,401);
  assert.equal((await f.request('/api/v1/auth/me','GET',undefined,'qlgd_session=invalid')).status,401);
  const {cookie}=await f.login();
  assert.equal((await f.request('/api/khoa','GET',undefined,cookie)).status,401);
});
test('Sai mật khẩu, không tồn tại và tài khoản khóa dùng thông báo chung',async t=>{
  const f=await fixture(t);const messages=[];
  for(const [name,password] of [['canbo','Wrong-password!'],['unknown',f.password],['locked',f.password]]){
    const {response}=await f.login(name,password);assert.equal(response.status,401);messages.push((await response.json()).message);
  }
  assert.equal(new Set(messages).size,1);
});
test('Tài khoản bị khóa hoặc đổi vai trò mất quyền ngay, dù cookie còn hạn',async t=>{
  const f=await fixture(t);const first=await f.login();
  f.users[1].trangThai=false;
  assert.equal((await f.request('/api/khoa','GET',undefined,first.cookie)).status,401);
  f.users[1].trangThai=true;
  const second=await f.login();f.users[1].vaiTro='SINHVIEN';
  assert.equal((await f.request('/api/khoa','GET',undefined,second.cookie)).status,401);
});
test('Đăng xuất thu hồi phiên trên server và không làm hỏng phiên khác',async t=>{
  const f=await fixture(t);const a=await f.login();const b=await f.login();
  assert.equal((await f.request('/api/v1/auth/logout','POST',{},a.cookie)).status,200);
  assert.equal((await f.request('/api/v1/auth/me','GET',undefined,a.cookie)).status,401);
  assert.equal((await f.request('/api/v1/auth/me','GET',undefined,b.cookie)).status,200);
});
test('Đổi mật khẩu: kiểm tra mật khẩu cũ, lưu bcrypt, thu hồi mọi phiên',async t=>{
  const f=await fixture(t);const a=await f.login();const b=await f.login();
  assert.equal((await f.request('/api/v1/auth/doi-mat-khau','PUT',{matKhauCu:'wrong',matKhauMoi:'New-password-2026!'},a.cookie)).status,400);
  assert.equal((await f.request('/api/v1/auth/doi-mat-khau','PUT',{matKhauCu:f.password,matKhauMoi:'New-password-2026!'},a.cookie)).status,200);
  assert.notEqual(f.users[1].matKhauHash,'New-password-2026!');assert.match(f.users[1].matKhauHash,/^\$2/);
  for(const cookie of [a.cookie,b.cookie]) assert.equal((await f.request('/api/v1/auth/me','GET',undefined,cookie)).status,401);
  assert.equal((await f.login('canbo',f.password)).response.status,401);
  assert.equal((await f.login('canbo','New-password-2026!')).response.status,200);
});
test('Chặn yêu cầu ghi từ nguồn khác hoặc thiếu header ứng dụng',async t=>{
  const f=await fixture(t);const {cookie}=await f.login();
  assert.equal((await f.request('/api/khoa','POST',{maKhoa:'A',tenKhoa:'A'},cookie,{Origin:'http://other.example'})).status,403);
  assert.equal((await f.request('/api/v1/auth/login','POST',{tenDangNhap:'canbo',matKhau:f.password},undefined,{'X-Requested-With':''})).status,403);
});
test('Giới hạn đăng nhập sai và kiểm tra đầu vào',async t=>{
  const f=await fixture(t,{loginLimit:2});
  assert.equal((await f.request('/api/v1/auth/login','POST',{})).status,400);
  assert.equal((await f.login('canbo','wrong')).response.status,401);
  assert.equal((await f.login('canbo','wrong')).response.status,429);
  assert.equal(validPassword('short'),false);assert.equal(validPassword('á'.repeat(37)),false);assert.equal(validPassword('Valid-Password!'),true);
  assert.throws(()=>createAuth({sql:f.sql,pool:f.pool},{secret:'short'}),/JWT_SECRET/);
});
