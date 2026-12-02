const express = require('express');
const cors = require('cors');
const { catalogs, validate } = require('./catalogs');
function createApp({ sql, pool }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000' }));
  app.use(express.json({ limit: '100kb' }));
  app.get('/api/health', (req,res) => res.json({ success: true, message: 'Backend Quản lý giảng dạy đang hoạt động' }));
  function inputs(request, catalog, values) {
    for (const field of catalog.fields) {
      // Giữ nguyên ngày/giờ địa phương: truyền ISO string, không đổi múi giờ.
      const type = field.type === 'number'
        ? field.integer ? sql.Int : sql.Decimal(3,2)
        : ['code','khoa','year'].includes(field.type) ? sql.VarChar(field.length)
        : sql.NVarChar(field.length || 40);
      request.input(field.name, type, values[field.name]);
    }
    return request;
  }
  for (const [slug,catalog] of Object.entries(catalogs)) {
    const base = '/api/' + slug;
    app.get(base, async (req,res,next) => {
      try { const result = await pool.request().execute('dbo.usp_LayDanhSach' + catalog.table); res.json({ success: true, data: result.recordset }); }
      catch (error) { next(error); }
    });
    for (const [method,suffix,action] of [['post','','Them'], ['put','/:ma','Sua']]) app[method](base + suffix, async (req,res,next) => {
      try {
        const values = validate(catalog, req.body, method === 'put' ? req.params.ma : undefined);
        await inputs(pool.request(), catalog, values).execute('dbo.usp_' + action + catalog.table);
        res.status(method === 'post' ? 201 : 200).json({ success: true, message: method === 'post' ? 'Thêm thành công.' : 'Cập nhật thành công.' });
      } catch (error) { next(error); }
    });
    if (catalog.status) app.patch(base + '/:ma/trang-thai', async (req,res,next) => {
      try {
        const ma = req.params.ma.toUpperCase();
        if (!/^[A-Z0-9_-]{1,10}$/.test(ma) || typeof req.body?.trangThai !== 'boolean') throw Object.assign(new Error('Mã hoặc trạng thái không hợp lệ.'), { status: 400 });
        await pool.request().input(catalog.key, sql.VarChar(10), ma).input('trangThai', sql.Bit, req.body.trangThai).execute('dbo.usp_DoiTrangThai' + catalog.table);
        res.json({ success: true, message: 'Đã cập nhật trạng thái.' });
      } catch (error) { next(error); }
    });
  }
  app.use((req,res) => res.status(404).json({ success: false, message: 'Không tìm thấy API.' }));
  app.use((error,req,res,next) => {
    const number = error.number ?? error.originalError?.info?.number;
    let status = error.status || 500;
    let message = status === 400 ? error.message : 'Không thể xử lý yêu cầu. Hãy thử lại.';
    if ([50012,2601,2627].includes(number)) { status = 409; message = 'Mã đã tồn tại.'; }
    else if (number === 50013) { status = 404; message = 'Không tìm thấy dữ liệu cần sửa.'; }
    else if (number === 547) { status = 409; message = 'Dữ liệu không hợp lệ hoặc đang được sử dụng.'; }
    else if (number >= 50010 && number <= 50019) { status = 400; message = error.message; }
    else if (number === 2812) { status = 503; message = 'Chưa cài thủ tục SQL. Chạy database/02_danh_muc.sql trước.'; }
    else if (error.type === 'entity.parse.failed') { status = 400; message = 'JSON gửi lên không hợp lệ.'; }
    if (status >= 500) console.error('API error:', error.message);
    res.status(status).json({ success: false, message });
  });
  return app;
}
module.exports = { createApp };

