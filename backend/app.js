const express = require('express');
const cors = require('cors');
const { catalogs, validate } = require('./catalogs');
const cookieParser = require('cookie-parser');
const { createAuth } = require('./auth');
const { createAccountRouter } = require('./accounts');
const { createClassRouter } = require('./classes');
const {createOperationRouter}=require('./operations');
const {createChatbotRouter}=require('./chatbot');
function createApp({ sql, pool }, authOptions = {}) {
  const app = express();
  app.disable('x-powered-by');
  const auth = createAuth({ sql, pool }, authOptions);
  app.use(cors({ origin: authOptions.origin ?? process.env.FRONTEND_URL ?? 'http://localhost:3000', credentials: true, allowedHeaders: ['Content-Type', 'X-Requested-With'] }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.use('/api', auth.checkWriteRequest);
  app.use('/api/v1/auth', auth.router);
  app.use('/api/v1/nguoi-dung', createAccountRouter({ sql, pool }, auth));
  app.use('/api/v1/lop-hoc-phan', createClassRouter({ sql, pool }, auth));
  app.use('/api/v1/nghiep-vu',createOperationRouter({sql,pool},auth));
  app.use('/api/v1/chatbot',createChatbotRouter({sql,pool},auth,authOptions.chatbot||{}));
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
    const base = ['/api/' + slug, '/api/v1/' + slug];
    app.use(base, auth.requireAuth, auth.requireRole('CANBO'));
    app.get(base, async (req,res,next) => {
      try { const result = await pool.request().execute('dbo.usp_LayDanhSach' + catalog.table); res.json({ success: true, data: result.recordset }); }
      catch (error) { next(error); }
    });
    for (const [method,suffix,action] of [['post','','Them'], ['put','/:ma','Sua']]) app[method](base.map(path => path + suffix), async (req,res,next) => {
      try {
        const values = validate(catalog, req.body, method === 'put' ? req.params.ma : undefined);
        await inputs(pool.request(), catalog, values).execute('dbo.usp_' + action + catalog.table);
        res.status(method === 'post' ? 201 : 200).json({ success: true, message: method === 'post' ? 'Thêm thành công.' : 'Cập nhật thành công.' });
      } catch (error) { next(error); }
    });
    if (catalog.status) app.patch(base.map(path => path + '/:ma/trang-thai'), async (req,res,next) => {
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
    else if (number === 2812) { status = 503; message = 'Chưa cài đủ thủ tục SQL. Hãy chạy các script 02 đến 07 trong thư mục database.'; }
    else if (number >= 50100 && number <= 50109) { status = number===50103?403:number===50104?404:number===50109?409:400; message=error.message; }
    else if (number === 50023) { status = 403; message = 'Bạn không có quyền thực hiện thao tác lớp học phần.'; }
    else if (number === 50024) { status = 404; message = 'Không tìm thấy lớp học phần.'; }
    else if (number === 50025) { status = 400; message = error.message; }
    else if (number >= 50020 && number <= 50029) { status = 409; message = error.message; }
    else if (number === 50070 || number === 50073) { status = 400; message = error.message; }
    else if (number === 50071) { status = 409; message = 'Tên đăng nhập, email hoặc mã hồ sơ đã tồn tại.'; }
    else if (number === 50072) { status = 403; message = 'Chỉ quản trị viên đang hoạt động được quản lý tài khoản.'; }
    else if (number === 50043) { status = 409; message = 'Tài khoản vừa thay đổi. Hãy đăng nhập lại rồi thử lại.'; }
    else if (error.type === 'entity.parse.failed') { status = 400; message = 'JSON gửi lên không hợp lệ.'; }
    if (status >= 500) console.error('API error:', error.message);
    res.status(status).json({ success: false, message });
  });
  return app;
}
module.exports = { createApp };

