const {test}=require('node:test');
const assert=require('node:assert/strict');
const {validateClass,classFilters}=require('./classes');
const {fixture}=require('./testing/helpers');
const path='/api/v1/lop-hoc-phan';
const input={maLopHocPhan:'CSDL01',maMonHoc:'CSDL',maHocKy:'HK1',siSoToiDa:40,maGiangVien:3};
test('Class validation respects SQL types, immutable code and optional teacher',()=>{
 assert.equal(validateClass({...input,maLopHocPhan:' csdl01 '}).maLopHocPhan,'CSDL01');
 assert.equal(validateClass({...input,maGiangVien:undefined}).maGiangVien,null);
 for(const v of [null,[],{...input,siSoToiDa:'40'},{...input,siSoToiDa:32768},{...input,siSoToiDa:0},{...input,maGiangVien:0},{...input,maGiangVien:'3'},{...input,maMonHoc:'x'.repeat(11)},{...input,maLopHocPhan:'a/b'}])assert.throws(()=>validateClass(v));
 assert.throws(()=>validateClass({...input,maLopHocPhan:'OTHER'},'CSDL01'));
 assert.equal('maGiangVien' in validateClass({...input,maGiangVien:99},'CSDL01'),false);
 assert.equal(classFilters({maHocKy:' hk1 '}).maHocKy,'HK1');
 for(const q of [{trang:'0'},{tuKhoa:['a','b']},{kichThuocTrang:'51'},{trangThai:'ROOT'},{maHocKy:['a','b']},{trangThai:['MOI_TAO']}])assert.throws(()=>classFilters(q));
});
test('Anonymous denied; QTV/student denied; teacher read-only for all class mutations',async t=>{
 const f=await fixture(t);
 for(const [url,method,body] of [[path,'GET'],[path+'/lua-chon','GET'],[path,'POST',input],[path+'/CSDL01','PUT',input],[path+'/CSDL01/phan-cong','PATCH',{maGiangVien:3}],[path+'/CSDL01/trang-thai','PATCH',{trangThai:'HUY'}]]){
  assert.equal((await f.request(url,method,body)).status,401);
  for(const name of ['qtv','sinhvien','giangvien']){
   const {cookie}=await f.login(name);const response=await f.request(url,method,body,cookie);
   assert.equal(response.status,name==='giangvien'&&url===path&&method==='GET'?200:403);
  }
 }
 assert.equal(f.calls.filter(c=>c.name==='dbo.usp_TaoLopHocPhan').length,0);
});
test('Staff create/edit/assign; server controls actor, initial state, lock and assignment audit fields',async t=>{
 const f=await fixture(t),{cookie}=await f.login();
 let r=await f.request(path,'POST',{...input,trangThai:'DANG_HOC',daKhoaDiem:true,maNguoiThucHien:999,maNguoiPhanCong:999,ngayPhanCong:'2000-01-01'},cookie);
 assert.equal(r.status,201);
 const call=f.calls.findLast(c=>c.name==='dbo.usp_TaoLopHocPhan');assert.equal(call.params.maNguoiThucHien,2);assert.equal('trangThai' in call.params,false);assert.equal('ngayPhanCong' in call.params,false);assert.equal('daKhoaDiem' in call.params,false);
 r=await f.request(path+'/CSDL01','PUT',{...input,siSoToiDa:45,maGiangVien:999},cookie);assert.equal(r.status,200);assert.equal(f.state.classes[0].siSoToiDa,45);assert.equal(f.state.classes[0].maGiangVien,3);
 r=await f.request(path+'/CSDL01/phan-cong','PATCH',{maGiangVien:null,maNguoiThucHien:999},cookie);assert.equal(r.status,200);assert.equal(f.state.classes[0].maGiangVien,null);
 assert.equal((await f.request(path+'/CSDL01/phan-cong','PATCH',{maGiangVien:3},cookie)).status,200);
 assert.equal((await f.request(path+'/CSDL01/trang-thai','PATCH',{trangThai:'HUY'},cookie)).status,200);
 assert.equal(f.state.classes[0].trangThai,'HUY');
 assert.equal((await f.request(path+'/lua-chon','GET',undefined,cookie)).status,200);
});
test('Teacher identity cannot be overridden by query; only assigned classes returned',async t=>{
 const f=await fixture(t),staff=await f.login();
 await f.request(path,'POST',input,staff.cookie);await f.request(path,'POST',{...input,maLopHocPhan:'UNASSIGNED',maGiangVien:null},staff.cookie);
 const gv=await f.login('giangvien');let r=await f.request(path+'?maNguoiThucHien=2&maGiangVien=2','GET',undefined,gv.cookie);
 const result=(await r.json()).data;assert.equal(result.total,1);assert.equal(result.items[0].maLopHocPhan,'CSDL01');
 const call=f.calls.findLast(c=>c.name==='dbo.usp_LayDanhSachLopHocPhan');assert.equal(call.params.maNguoiThucHien,3);assert.equal('maGiangVien' in call.params,false);
 r=await f.request(path+'?kichThuocTrang=1&trang=2','GET',undefined,staff.cookie);assert.equal((await r.json()).data.items[0].maLopHocPhan,'UNASSIGNED');
 r=await f.request(path+'?maHocKy=HK2','GET',undefined,staff.cookie);assert.equal((await r.json()).data.total,0);
});
test('Invalid writes never reach mutation procedures; duplicate/missing/business conflicts retain HTTP semantics',async t=>{
 const f=await fixture(t),{cookie}=await f.login();
 assert.equal((await f.request(path,'POST',{...input,siSoToiDa:1.5},cookie)).status,400);
 assert.equal((await f.request(path+'/CSDL01/phan-cong','PATCH',{},cookie)).status,400);
 assert.equal((await f.request(path+'/CSDL01/trang-thai','PATCH',{trangThai:'OPEN'},cookie)).status,400);
 assert.equal(f.calls.some(c=>['dbo.usp_TaoLopHocPhan','dbo.usp_PhanCongGiangVien','dbo.usp_DoiTrangThaiLopHocPhan'].includes(c.name)),false);
 assert.equal((await f.request(path,'POST',input,cookie)).status,201);
 assert.equal((await f.request(path,'POST',input,cookie)).status,409);
 assert.equal((await f.request(path+'/MISSING','PUT',{...input,maLopHocPhan:'MISSING'},cookie)).status,404);
 for(const [number,status] of [[50021,409],[50022,409],[50023,403],[50025,400],[50026,409],[50029,409]]){
  f.state.classError={number,message:'Business rule test'};
  assert.equal((await f.request(path+'/CSDL01/phan-cong','PATCH',{maGiangVien:3},cookie)).status,status);
 }
});
test('Class mutations retain existing request-origin protection and no hard delete route',async t=>{
 const f=await fixture(t),{cookie}=await f.login();
 assert.equal((await f.request(path,'POST',input,cookie,{Origin:'http://untrusted.invalid'})).status,403);
 assert.equal((await f.request(path+'/CSDL01','DELETE',{},cookie)).status,404);
 assert.equal(f.calls.some(c=>c.name==='dbo.usp_TaoLopHocPhan'),false);
});
