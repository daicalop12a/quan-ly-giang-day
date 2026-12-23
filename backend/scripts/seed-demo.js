require('dotenv').config();
const bcrypt = require('bcryptjs');
const { randomBytes } = require('node:crypto');
const { sql, pool } = require('../db');

async function seedDemo() {
  if (process.env.NODE_ENV === 'production') throw new Error('Không tạo tài khoản demo trên production.');
  const accounts = [['demo_quantri','QTV'],['demo_canbo','CANBO'],['demo_giangvien','GIANGVIEN'],['demo_sinhvien','SINHVIEN']];
  try {
    await pool.connect();
    for (const [name, role] of accounts) {
      const password = randomBytes(15).toString('base64url');
      const hash = await bcrypt.hash(password,12);
      const result = await pool.request().input('tenDangNhap',sql.VarChar(50),name).input('matKhauHash',sql.VarChar(255),hash).input('vaiTro',sql.VarChar(20),role).input('datLaiMatKhau',sql.Bit,process.argv.includes('--reset')).execute('dbo.usp_TaoTaiKhoanDemo');
      if (result.recordset[0]?.daTao) console.log(`${name} | ${role} | Mật khẩu: ${password}`);
      else console.log(`${name}: đã tồn tại, giữ nguyên mật khẩu và dữ liệu.`);
    }
    console.log('Lưu các mật khẩu vừa hiển thị để thử đăng nhập. Chương trình không ghi mật khẩu ra file.');
  } finally { await pool.close(); }
}
seedDemo().catch(error => { console.error('Không tạo được tài khoản thử:',error.message); process.exitCode=1; });
