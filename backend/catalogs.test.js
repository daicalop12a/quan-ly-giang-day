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
  assert.equal(validate(catalogs['hoc-ky'],semester).dangKyTu,'2026-08-01T08:00:00');
  for (const values of [{ngayBatDau:'2026-02-30'},{ngayKetThuc:'2026-01-01'},{dangKyDen:'2026-07-01T08:00'},{namHoc:'2026-2028'},{dangKyTu:'2026-08-01T25:00'}]) assert.throws(()=>validate(catalogs['hoc-ky'],{...semester,...values}));
});
test('Phòng học kiểm tra sức chứa và loại phòng', () => {
  const room={maPhong:'A1',tenPhong:'Phòng A1',sucChua:40,loaiPhong:'LY_THUYET'};
  assert.equal(validate(catalogs['phong-hoc'],room).sucChua,40);
  assert.throws(()=>validate(catalogs['phong-hoc'],{...room,sucChua:0}));
  assert.throws(()=>validate(catalogs['phong-hoc'],{...room,loaiPhong:'OTHER'}));
});

 test('Datetime-local is normalized to ISO with seconds without timezone conversion', () => {
 const input={...semester,maHocKy:'HK1A',ngayBatDau:'2026-12-23',ngayKetThuc:'2027-01-09',dangKyTu:'2026-12-28T00:10',dangKyDen:'2026-12-31T23:35',danhGiaTu:'2027-01-10T23:35',danhGiaDen:'2027-01-23T23:35'};
 const value=validate(catalogs['hoc-ky'],input);
 assert.equal(value.dangKyTu,'2026-12-28T00:10:00');
 assert.equal(value.dangKyDen,'2026-12-31T23:35:00');
 assert.equal(value.danhGiaTu,'2027-01-10T23:35:00');
 assert.equal(value.danhGiaDen,'2027-01-23T23:35:00');
 assert.equal(validate(catalogs['hoc-ky'],{...input,dangKyTu:'2026-12-28T00:10:25.123'}).dangKyTu,'2026-12-28T00:10:25.123');
 });
