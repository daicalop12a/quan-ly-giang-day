const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { randomUUID } = require('node:crypto');
const { rateLimit } = require('express-rate-limit');

const COOKIE_NAME = 'qlgd_session';
const ROLES = ['QTV', 'CANBO', 'GIANGVIEN', 'SINHVIEN'];
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const validPassword = value => typeof value === 'string' && value.length >= 8 && Buffer.byteLength(value, 'utf8') <= 72;
function publicUser(user) {
  return { maNguoiDung: user.maNguoiDung, tenDangNhap: user.tenDangNhap, hoTen: user.hoTen, vaiTro: user.vaiTro, maHoSo: user.maHoSo ?? null };
}

function createAuth({ sql, pool }, options = {}) {
  const secret = options.secret ?? process.env.JWT_SECRET;
  if (typeof secret !== 'string' || Buffer.byteLength(secret, 'utf8') < 32) throw new Error('JWT_SECRET cần ít nhất 32 byte. Hãy cấu hình backend/.env.');
  const origin = options.origin ?? process.env.FRONTEND_URL ?? 'http://localhost:3000';
  const production = options.production ?? process.env.NODE_ENV === 'production';
  const expiresIn = options.expiresIn ?? process.env.JWT_EXPIRES_IN ?? '2h';
  if (production && !origin.startsWith('https://')) throw new Error('FRONTEND_URL phải dùng HTTPS khi chạy production.');
  const cookieOptions = { httpOnly: true, secure: production, sameSite: 'strict', path: '/' };
  const verifyOptions = { algorithms: ['HS256'], issuer: 'quan-ly-giang-day', audience: 'quan-ly-giang-day-web' };
  const sessions = new Map();
  // Danh sách phiên nằm trên server: đăng xuất có hiệu lực ngay.
  // Khởi động lại BE sẽ kết thúc mọi phiên, người dùng đăng nhập lại.
  const dummyHash = bcrypt.hashSync(randomUUID(), 12);
  const router = express.Router();
  const clearCookie = res => res.clearCookie(COOKIE_NAME, cookieOptions);
  const cleanup = () => { for (const [id, session] of sessions) if (session.exp <= Date.now()) sessions.delete(id); };
  const revokeUser = id => { for (const [key, session] of sessions) if (session.userId === id) sessions.delete(key); };

  // Header tùy chỉnh + kiểm tra Origin chặn yêu cầu ghi từ trang khác.
  function checkWriteRequest(req, res, next) {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    if (req.get('X-Requested-With') !== 'QuanLyGiangDay' || (req.get('Origin') && req.get('Origin') !== origin)) return fail(res, 403, 'Nguồn yêu cầu không được phép.');
    if (!req.is('application/json')) return fail(res, 415, 'Yêu cầu phải sử dụng JSON.');
    next();
  }

  async function requireAuth(req, res, next) {
    const token = req.cookies?.[COOKIE_NAME];
    let claims;
    try {
      claims = jwt.verify(token, secret, verifyOptions);
      if (!claims || typeof claims !== 'object' || !/^\d+$/.test(claims.sub || '') || !Number.isSafeInteger(Number(claims.sub)) || !claims.jti) throw new Error('Invalid claims');
      const session = sessions.get(claims.jti);
      if (!session || session.exp <= Date.now() || session.userId !== Number(claims.sub)) throw new Error('Session ended');
    } catch {
      clearCookie(res);
      return fail(res, 401, 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    }
    try {
      const result = await pool.request().input('maNguoiDung', sql.Int, Number(claims.sub)).execute('dbo.usp_LayNguoiDungHienTai');
      const user = result.recordset[0];
      const session = sessions.get(claims.jti);
      // Đọc tài khoản mới nhất mỗi request để khóa tài khoản/đổi quyền có hiệu lực ngay.
      if (!user?.trangThai || !ROLES.includes(user.vaiTro) || user.vaiTro !== session?.role || user.matKhauHash !== session?.passwordHash) {
        sessions.delete(claims.jti); clearCookie(res);
        return fail(res, 401, 'Tài khoản hoặc phiên đăng nhập đã thay đổi. Vui lòng đăng nhập lại.');
      }
      req.user = publicUser(user);
      req.auth = { sessionId: claims.jti, passwordHash: user.matKhauHash };
      next();
    } catch (error) { next(error); }
  }
  const requireRole = (...roles) => (req, res, next) => {
    if (!req.user) return fail(res, 401, 'Vui lòng đăng nhập.');
    if (!roles.includes(req.user.vaiTro)) return fail(res, 403, 'Bạn không có quyền sử dụng chức năng này.');
    next();
  };
  const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: options.loginLimit ?? 10, skipSuccessfulRequests: true, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, message: 'Đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau 15 phút.' } });
  const passwordLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, message: 'Đã thử đổi mật khẩu quá nhiều lần. Vui lòng thử lại sau.' } });

  router.post('/login', loginLimit, async (req, res, next) => {
    const { tenDangNhap, matKhau } = req.body ?? {};
    if (typeof tenDangNhap !== 'string' || !tenDangNhap.trim() || tenDangNhap.trim().length > 50 || typeof matKhau !== 'string' || !matKhau || Buffer.byteLength(matKhau, 'utf8') > 72) return fail(res, 400, 'Thông tin đăng nhập không hợp lệ.');
    try {
      const result = await pool.request().input('tenDangNhap', sql.VarChar(50), tenDangNhap.trim()).execute('dbo.usp_LayTaiKhoanDangNhap');
      const user = result.recordset[0];
      const hash = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(user?.matKhauHash || '') ? user.matKhauHash : dummyHash;
      const correct = await bcrypt.compare(matKhau, hash);
      if (!user?.trangThai || !correct || hash === dummyHash || !ROLES.includes(user.vaiTro)) return fail(res, 401, 'Thông tin đăng nhập không đúng hoặc tài khoản không khả dụng.');
      const jti = randomUUID();
      const token = jwt.sign({ vaiTro: user.vaiTro }, secret, { algorithm: 'HS256', expiresIn, issuer: verifyOptions.issuer, audience: verifyOptions.audience, subject: String(user.maNguoiDung), jwtid: jti });
      const { exp } = jwt.decode(token);
      cleanup();
      sessions.set(jti, { userId: user.maNguoiDung, role: user.vaiTro, passwordHash: user.matKhauHash, exp: exp * 1000 });
      res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: Math.max(0, exp * 1000 - Date.now()) });
      res.json({ success: true, data: publicUser(user) });
    } catch (error) { next(error); }
  });

  router.get('/me', requireAuth, (req, res) => res.json({ success: true, data: req.user }));
  router.post('/logout', (req, res) => {
    try { const claims = jwt.verify(req.cookies?.[COOKIE_NAME], secret, verifyOptions); sessions.delete(claims.jti); } catch { /* Cookie hết hạn vẫn được xóa. */ }
    clearCookie(res);
    res.json({ success: true, message: 'Đã đăng xuất.' });
  });
  router.put('/doi-mat-khau', requireAuth, passwordLimit, async (req, res, next) => {
    const { matKhauCu, matKhauMoi } = req.body ?? {};
    if (typeof matKhauCu !== 'string' || !matKhauCu || Buffer.byteLength(matKhauCu, 'utf8') > 72 || !validPassword(matKhauMoi)) return fail(res, 400, 'Mật khẩu mới cần ít nhất 8 ký tự và không quá 72 byte UTF-8.');
    if (matKhauCu === matKhauMoi) return fail(res, 400, 'Mật khẩu mới phải khác mật khẩu hiện tại.');
    try {
      if (!await bcrypt.compare(matKhauCu, req.auth.passwordHash)) return fail(res, 400, 'Mật khẩu hiện tại không đúng.');
      const hash = await bcrypt.hash(matKhauMoi, 12);
      await pool.request().input('maNguoiDung', sql.Int, req.user.maNguoiDung).input('matKhauHashCu', sql.VarChar(255), req.auth.passwordHash).input('matKhauHashMoi', sql.VarChar(255), hash).execute('dbo.usp_DoiMatKhau');
      revokeUser(req.user.maNguoiDung); clearCookie(res);
      res.json({ success: true, message: 'Đã đổi mật khẩu. Vui lòng đăng nhập lại trên các thiết bị.' });
    } catch (error) { next(error); }
  });
  return { router, requireAuth, requireRole, checkWriteRequest };
}
module.exports = { createAuth, COOKIE_NAME, ROLES, validPassword };
