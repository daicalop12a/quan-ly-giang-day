require('dotenv').config();
const { sql, pool } = require('./db');
const { createApp } = require('./app');
async function startServer() {
  try {
    await pool.connect();
    console.log('Đã kết nối SQL Server');
    const server = createApp({ sql, pool }).listen(Number(process.env.PORT) || 5000, '127.0.0.1', () => {
      console.log('Backend đang chạy: http://localhost:' + (Number(process.env.PORT) || 5000));
    });
    const stop = () => server.close(async () => { await pool.close(); process.exit(0); });
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
  } catch (error) {
    console.error('Không thể khởi động backend:', error.message);
    process.exitCode = 1;
  }
}
startServer();

