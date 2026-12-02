require("dotenv").config();

const sql = require("mssql/msnodesqlv8");

const connectionString = [
  `Driver={${process.env.DB_DRIVER}}`,
  `Server=${process.env.DB_SERVER}`,
  `Database=${process.env.DB_NAME}`,
  "Trusted_Connection=Yes",
  "Encrypt=Yes",
  "TrustServerCertificate=Yes",
].join(";") + ";";

const pool = new sql.ConnectionPool({
  connectionString,
  connectionTimeout: 15000,
  requestTimeout: 15000,
});

pool.on("error", (error) => {
  console.error("Lỗi kết nối SQL Server:", error.message);
});

module.exports = { sql, pool };