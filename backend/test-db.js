const { pool } = require("./db");

async function testConnection() {
  try {
    await pool.connect();

    const result = await pool.request().query(`
      SELECT
        DB_NAME() AS tenDatabase,
        (
          SELECT COUNT(*)
          FROM sys.tables
          WHERE schema_id = SCHEMA_ID(N'dbo')
        ) AS soBang;
    `);

    console.log("Kết nối SQL Server thành công!");
    console.table(result.recordset);
  } catch (error) {
    console.error("Kết nối thất bại:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.close();
  }
}

testConnection();