const code = (name, label, length) => ({ name, label, type: 'code', length });
const text = (name, label, length) => ({ name, label, type: 'text', length });
const number = (name, label, min, max, integer = true) => ({ name, label, type: 'number', min, max, integer });
const date = (name, label, type = 'date') => ({ name, label, type });
const catalogs = {
  khoa: { table: 'Khoa', key: 'maKhoa', title: 'Khoa', status: true, fields: [code('maKhoa', 'Mã khoa', 10), text('tenKhoa', 'Tên khoa', 100)] },
  'phong-hoc': { table: 'PhongHoc', key: 'maPhong', title: 'Phòng học', status: true, fields: [code('maPhong', 'Mã phòng', 10), text('tenPhong', 'Tên phòng', 50), number('sucChua', 'Sức chứa', 1, 32767), { name: 'loaiPhong', label: 'Loại phòng', type: 'select', choices: ['LY_THUYET', 'THUC_HANH'] }] },
  'mon-hoc': { table: 'MonHoc', key: 'maMonHoc', title: 'Môn học', status: true, fields: [code('maMonHoc', 'Mã môn học', 10), text('tenMonHoc', 'Tên môn học', 150), number('soTinChi', 'Số tín chỉ', 1, 255), number('soTiet', 'Số tiết', 1, 32767), number('tyLeQuaTrinh', 'Tỷ lệ quá trình', 0, 1, false), number('tyLeCuoiKy', 'Tỷ lệ cuối kỳ', 0, 1, false), { name: 'maKhoa', label: 'Khoa quản lý', type: 'khoa', length: 10 }] },
  'hoc-ky': { table: 'HocKy', key: 'maHocKy', title: 'Học kỳ', status: false, fields: [code('maHocKy', 'Mã học kỳ', 10), text('tenHocKy', 'Tên học kỳ', 50), { name: 'namHoc', label: 'Năm học', type: 'year', length: 9 }, date('ngayBatDau', 'Ngày bắt đầu'), date('ngayKetThuc', 'Ngày kết thúc'), date('dangKyTu', 'Mở đăng ký', 'datetime'), date('dangKyDen', 'Đóng đăng ký', 'datetime'), date('danhGiaTu', 'Mở đánh giá', 'datetime'), date('danhGiaDen', 'Đóng đánh giá', 'datetime')] },
};
function validDate(value, datetime) {
  const pattern = datetime ? /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?$/ : /^\d{4}-\d{2}-\d{2}$/;
  if (typeof value !== 'string' || !pattern.test(value)) return false;
  const parsed = new Date(value.slice(0, 10) + 'T00:00:00Z');
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value.slice(0, 10)) return false;
  return Number(value.slice(0, 4)) >= 1 && (!datetime || (Number(value.slice(11,13)) < 24 && Number(value.slice(14,16)) < 60 && (!value.slice(17,19) || Number(value.slice(17,19)) < 60)));
}
function validate(catalog, body, routeKey) {
  const values = {};
  for (const field of catalog.fields) {
    let value = field.name === catalog.key && routeKey !== undefined ? routeKey : body?.[field.name];
    if (typeof value === 'string') value = value.trim();
    const fail = () => { throw Object.assign(new Error(field.label + ' không hợp lệ.'), { status: 400 }); };
    if (field.type === 'number') {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < field.min || value > field.max || (field.integer && !Number.isInteger(value)) || (!field.integer && Math.abs(value * 100 - Math.round(value * 100)) > 1e-8)) fail();
    } else {
      if (typeof value !== 'string' || !value || (field.length && value.length > field.length)) fail();
      if (field.type === 'code' || field.type === 'khoa') { value = value.toUpperCase(); if (!/^[A-Z0-9_-]+$/.test(value)) fail(); }
      if (field.type === 'select' && !field.choices.includes(value)) fail();
      if (['date', 'datetime'].includes(field.type) && !validDate(value, field.type === 'datetime')) fail();
      // datetime-local omits :ss when seconds are zero; SQL ISO style 126 needs the full time.
      if (field.type === 'datetime' && value.length === 16) value += ':00';
      if (field.type === 'year' && (!/^\d{4}-\d{4}$/.test(value) || Number(value.slice(0,4)) < 1900 || Number(value.slice(5)) !== Number(value.slice(0,4)) + 1)) fail();
    }
    values[field.name] = value;
  }
  if (catalog.table === 'MonHoc' && Math.abs(values.tyLeQuaTrinh + values.tyLeCuoiKy - 1) > 1e-8) throw Object.assign(new Error('Tổng hai tỷ lệ điểm phải bằng 1.'), { status: 400 });
  if (catalog.table === 'HocKy') for (const [start,end] of [['ngayBatDau','ngayKetThuc'], ['dangKyTu','dangKyDen'], ['danhGiaTu','danhGiaDen']]) if (new Date(values[start]).getTime() >= new Date(values[end]).getTime()) throw Object.assign(new Error('Thời điểm bắt đầu phải trước thời điểm kết thúc.'), { status: 400 });
  return values;
}
module.exports = { catalogs, validate };

