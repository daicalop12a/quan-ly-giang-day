require('dotenv').config();
const { sql, pool } = require('./db');
const { createApp } = require('./app');
async function startServer() {
  try {
    const app = createApp({ sql, pool });
    await pool.connect();
    console.log('Đã kết nối SQL Server');
    const server = app.listen(Number(process.env.PORT) || 5000, '127.0.0.1', () => {
      console.log('Backend đang chạy: http://localhost:' + (Number(process.env.PORT) || 5000));
    });
    server.on('error', async error => {
      console.error('Không mở được cổng backend:', error.message);
      await pool.close();
      process.exitCode = 1;
    });
    const stop = () => server.close(async () => { await pool.close(); process.exit(0); });
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
  } catch (error) {
    console.error('Không thể khởi động backend:', error.message);
    await pool.close();
    process.exitCode = 1;
  }
}
startServer();

