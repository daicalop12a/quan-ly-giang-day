const { test } = require('node:test');
const assert = require('node:assert/strict');
const { catalogs, validate } = require('./catalogs');
const { createApp } = require('./app');

test('Mã được chuẩn hóa; từ chối tên trống và chuỗi quá dài', () => {
  assert.equal(validate(catalogs.khoa,{maKhoa:' cntt ',tenKhoa:' Công nghệ thông tin '}).maKhoa,'CNTT');
  for (const input of [{maKhoa:'X',tenKhoa:' '},{maKhoa:'X'.repeat(11),tenKhoa:'Tên'},{maKhoa:"X';DROP",tenKhoa:'Tên'}]) assert.throws(()=>validate(catalogs.khoa,input));
});
const subject = {maMonHoc:'CSDL',tenMonHoc:'Cơ sở dữ liệu',soTinChi:3,soTiet:45,tyLeQuaTrinh:0.4,tyLeCuoiKy:0.6,maKhoa:'CNTT'};
test('Tỷ lệ điểm phải bằng 1; không âm; tối đa hai số thập phân', () => {
  assert.equal(validate(catalogs['mon-hoc'],subject).soTinChi,3);
  for(const values of [{tyLeCuoiKy:0.5},{tyLeQuaTrinh:-0.1},{tyLeQuaTrinh:0.333,tyLeCuoiKy:0.667},{soTinChi:1.5},{soTinChi:'3'}]) assert.throws(()=>validate(catalogs['mon-hoc'],{...subject,...values}));
});
const semester = {maHocKy:'HK1',tenHocKy:'Học kỳ 1',namHoc:'2026-2027',ngayBatDau:'2026-09-01',ngayKetThuc:'2027-01-01',dangKyTu:'2026-08-01T08:00',dangKyDen:'2026-08-15T18:00',danhGiaTu:'2026-12-01T08:00',danhGiaDen:'2026-12-15T18:00'};
test('Học kỳ từ chối ngày không tồn tại và thời gian đảo ngược', () => {
  assert.equal(validate(catalogs['hoc-ky'],semester).dangKyTu,'2026-08-01T08:00');
  for (const values of [{ngayBatDau:'2026-02-30'},{ngayKetThuc:'2026-01-01'},{dangKyDen:'2026-07-01T08:00'},{namHoc:'2026-2028'},{dangKyTu:'2026-08-01T25:00'}]) assert.throws(()=>validate(catalogs['hoc-ky'],{...semester,...values}));
});
test('Phòng học kiểm tra sức chứa và loại phòng', () => {
  const room={maPhong:'A1',tenPhong:'Phòng A1',sucChua:40,loaiPhong:'LY_THUYET'};
  assert.equal(validate(catalogs['phong-hoc'],room).sucChua,40);
  assert.throws(()=>validate(catalogs['phong-hoc'],{...room,sucChua:0}));
  assert.throws(()=>validate(catalogs['phong-hoc'],{...room,loaiPhong:'OTHER'}));
});
test('HTTP API truyền tham số procedure, chặn dữ liệu sai, ánh xạ xung đột', async (t) => {
  const calls=[]; let sqlError=null;
  const pool={request(){const params={};return {input(name,type,value){params[name]=value;return this;},async execute(name){calls.push({name,params});if(sqlError)throw sqlError;return {recordset:[{maKhoa:'CNTT',tenKhoa:'Công nghệ thông tin',trangThai:true}]};}};}};
  const sql={Int:'int',Bit:'bit',VarChar:n=>'varchar'+n,NVarChar:n=>'nvarchar'+n,Decimal:()=> 'decimal'};
  const server=createApp({sql,pool}).listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base='http://127.0.0.1:'+server.address().port;
  const request=(path,method='GET',body)=>fetch(base+path,{method,headers:{'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
  assert.equal((await request('/api/khoa')).status,200);
  assert.equal(calls.at(-1).name,'dbo.usp_LayDanhSachKhoa');
  assert.equal((await request('/api/khoa','POST',{maKhoa:'kt',tenKhoa:'Kinh tế'})).status,201);
  assert.equal(calls.at(-1).params.maKhoa,'KT');
  assert.equal((await request('/api/khoa/CNTT','PUT',{tenKhoa:'Tên mới'})).status,200);
  assert.equal(calls.at(-1).name,'dbo.usp_SuaKhoa');
  assert.equal((await request('/api/khoa/CNTT/trang-thai','PATCH',{trangThai:false})).status,200);
  assert.equal(calls.at(-1).params.trangThai,false);
  const count=calls.length;
  assert.equal((await request('/api/mon-hoc','POST',{...subject,tyLeCuoiKy:0.3})).status,400);
  assert.equal(calls.length,count);
  assert.equal((await request('/api/khoa/CNTT/trang-thai','PATCH',{trangThai:'false'})).status,400);
  sqlError={number:2627};assert.equal((await request('/api/khoa','POST',{maKhoa:'KT',tenKhoa:'Kinh tế'})).status,409);
  sqlError={number:50013};assert.equal((await request('/api/khoa/NO','PUT',{tenKhoa:'Tên'})).status,404);
  sqlError=null;assert.equal((await request('/api/unknown')).status,404);
});
