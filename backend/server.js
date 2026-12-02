const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { sql , pool } = require("./db");

const app = express();
const port = Number(process.env.PORT) || 5000;

app.use(
  cors({
    origin: "http://localhost:3000",
  })
);

app.use(express.json());

// Kiểm tra backend.
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Backend Quản lý giảng dạy đang hoạt động",
  });
});

// Lấy danh sách khoa.
app.get("/api/khoa", async (req, res) => {
  try {
    const result = await pool
      .request()
      .execute("dbo.usp_LayDanhSachKhoa");

    res.json({
      success: true,
      data: result.recordset,
    });
  } catch (error) {
    console.error("Lỗi lấy danh sách khoa:", error.message);

    res.status(500).json({
      success: false,
      message: "Không thể lấy danh sách khoa",
    });
  }
});
app.post("/api/khoa", async (req, res) => {
  const { maKhoa, tenKhoa } = req.body ?? {};

  if (typeof maKhoa !== "string" || typeof tenKhoa !== "string") {
    return res.status(400).json({
      success: false,
      message: "Mã khoa và tên khoa phải là chuỗi.",
    });
  }

  const ma = maKhoa.trim().toUpperCase();
  const ten = tenKhoa.trim();

  if (!/^[A-Z0-9_-]{1,10}$/.test(ma)) {
    return res.status(400).json({
      success: false,
      message: "Mã khoa gồm 1–10 ký tự: chữ không dấu, số, _ hoặc -.",
    });
  }

  if (ten.length === 0 || ten.length > 100) {
    return res.status(400).json({
      success: false,
      message: "Tên khoa phải có từ 1 đến 100 ký tự.",
    });
  }

  try {
    await pool
      .request()
      .input("maKhoa", sql.VarChar(10), ma)
      .input("tenKhoa", sql.NVarChar(100), ten)
      .execute("dbo.usp_ThemKhoa");

    return res.status(201).json({
      success: true,
      message: "Thêm khoa thành công.",
    });
  } catch (error) {
    console.error("Lỗi thêm khoa:", error.message);

    const number =
      error.number ?? error.originalError?.info?.number;

    if ([50012, 2601, 2627].includes(number)) {
      return res.status(409).json({
        success: false,
        message: "Mã khoa đã tồn tại.",
      });
    }

    if ([50010, 50011].includes(number)) {
      return res.status(400).json({
        success: false,
        message: "Mã khoa và tên khoa không được để trống.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Không thể thêm khoa. Hãy thử lại.",
    });
  }
});
// Kết nối database trước khi mở API.
async function startServer() {
  try {
    await pool.connect();

    console.log("Đã kết nối SQL Server");

    app.listen(port, "127.0.0.1", () => {
      console.log(`Backend đang chạy: http://localhost:${port}`);
    });
  } catch (error) {
    console.error("Không thể khởi động backend:", error.message);
    process.exitCode = 1;
  }
}

startServer();