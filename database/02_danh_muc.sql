-- Cap nhat procedure cho 4 danh muc tren CSDL 12 bang.
-- KHONG tao/xoa bang, KHONG them du lieu mau.
-- Chay toan bo file trong SSMS. Co the chay lai.
USE [QuanLyGiangDay_V2];
GO
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

CREATE OR ALTER PROCEDURE dbo.usp_LayDanhSachKhoa
AS
BEGIN
 SET NOCOUNT ON;
 SELECT maKhoa, tenKhoa, trangThai FROM dbo.Khoa ORDER BY maKhoa;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_ThemKhoa
 @maKhoa NVARCHAR(4000),
 @tenKhoa NVARCHAR(4000)
AS
BEGIN
 SET NOCOUNT ON;
 SET XACT_ABORT ON;
 IF @maKhoa IS NULL THROW 50010, N'Thiếu Mã khoa.', 1;
 SET @maKhoa = LTRIM(RTRIM(@maKhoa));
 SET @maKhoa = UPPER(@maKhoa);
 IF LEN(@maKhoa) = 0 OR LEN(@maKhoa) > 10 OR @maKhoa COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%' THROW 50010, N'Mã khoa không hợp lệ.', 1;
 IF @tenKhoa IS NULL THROW 50010, N'Thiếu Tên khoa.', 1;
 SET @tenKhoa = LTRIM(RTRIM(@tenKhoa));
 IF LEN(@tenKhoa) = 0 OR LEN(@tenKhoa) > 100 THROW 50010, N'Tên khoa không hợp lệ.', 1;
 BEGIN TRY

  INSERT INTO dbo.Khoa (maKhoa, tenKhoa) VALUES (@maKhoa, @tenKhoa);

 END TRY
 BEGIN CATCH
  IF ERROR_NUMBER() IN (2601,2627) THROW 50012, N'Mã đã tồn tại.', 1;
  THROW;
 END CATCH;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_SuaKhoa
 @maKhoa NVARCHAR(4000),
 @tenKhoa NVARCHAR(4000)
AS
BEGIN
 SET NOCOUNT ON;
 SET XACT_ABORT ON;
 IF @maKhoa IS NULL THROW 50010, N'Thiếu Mã khoa.', 1;
 SET @maKhoa = LTRIM(RTRIM(@maKhoa));
 SET @maKhoa = UPPER(@maKhoa);
 IF LEN(@maKhoa) = 0 OR LEN(@maKhoa) > 10 OR @maKhoa COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%' THROW 50010, N'Mã khoa không hợp lệ.', 1;
 IF @tenKhoa IS NULL THROW 50010, N'Thiếu Tên khoa.', 1;
 SET @tenKhoa = LTRIM(RTRIM(@tenKhoa));
 IF LEN(@tenKhoa) = 0 OR LEN(@tenKhoa) > 100 THROW 50010, N'Tên khoa không hợp lệ.', 1;
 BEGIN TRY

  UPDATE dbo.Khoa SET tenKhoa=@tenKhoa WHERE maKhoa=@maKhoa;

  IF @@ROWCOUNT=0 THROW 50013, N'Không tìm thấy dữ liệu cần sửa.', 1;

 END TRY
 BEGIN CATCH
  IF ERROR_NUMBER() IN (2601,2627) THROW 50012, N'Mã đã tồn tại.', 1;
  THROW;
 END CATCH;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_DoiTrangThaiKhoa
 @maKhoa VARCHAR(10), @trangThai BIT
AS
BEGIN
 SET NOCOUNT ON;
 IF @trangThai IS NULL THROW 50010, N'Trạng thái không hợp lệ.', 1;
 UPDATE dbo.Khoa SET trangThai=@trangThai WHERE maKhoa=@maKhoa;
 IF @@ROWCOUNT=0 THROW 50013, N'Không tìm thấy dữ liệu cần sửa.', 1;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_LayDanhSachPhongHoc
AS
BEGIN
 SET NOCOUNT ON;
 SELECT maPhong, tenPhong, sucChua, loaiPhong, trangThai FROM dbo.PhongHoc ORDER BY maPhong;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_ThemPhongHoc
 @maPhong NVARCHAR(4000),
 @tenPhong NVARCHAR(4000),
 @sucChua DECIMAL(18,4),
 @loaiPhong NVARCHAR(4000)
AS
BEGIN
 SET NOCOUNT ON;
 SET XACT_ABORT ON;
 IF @maPhong IS NULL THROW 50010, N'Thiếu Mã phòng.', 1;
 SET @maPhong = LTRIM(RTRIM(@maPhong));
 SET @maPhong = UPPER(@maPhong);
 IF LEN(@maPhong) = 0 OR LEN(@maPhong) > 10 OR @maPhong COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%' THROW 50010, N'Mã phòng không hợp lệ.', 1;
 IF @tenPhong IS NULL THROW 50010, N'Thiếu Tên phòng.', 1;
 SET @tenPhong = LTRIM(RTRIM(@tenPhong));
 IF LEN(@tenPhong) = 0 OR LEN(@tenPhong) > 50 THROW 50010, N'Tên phòng không hợp lệ.', 1;
 IF @sucChua IS NULL THROW 50010, N'Thiếu Sức chứa.', 1;
 IF @sucChua < 1 OR @sucChua > 32767 OR @sucChua <> FLOOR(@sucChua) THROW 50010, N'Sức chứa không hợp lệ.', 1;
 IF @loaiPhong IS NULL THROW 50010, N'Thiếu Loại phòng.', 1;
 SET @loaiPhong = LTRIM(RTRIM(@loaiPhong));
 IF LEN(@loaiPhong) = 0 OR @loaiPhong NOT IN (N'LY_THUYET', N'THUC_HANH') THROW 50010, N'Loại phòng không hợp lệ.', 1;
 BEGIN TRY

  INSERT INTO dbo.PhongHoc (maPhong, tenPhong, sucChua, loaiPhong) VALUES (@maPhong, @tenPhong, @sucChua, @loaiPhong);

 END TRY
 BEGIN CATCH
  IF ERROR_NUMBER() IN (2601,2627) THROW 50012, N'Mã đã tồn tại.', 1;
  THROW;
 END CATCH;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_SuaPhongHoc
 @maPhong NVARCHAR(4000),
 @tenPhong NVARCHAR(4000),
 @sucChua DECIMAL(18,4),
 @loaiPhong NVARCHAR(4000)
AS
BEGIN
 SET NOCOUNT ON;
 SET XACT_ABORT ON;
 IF @maPhong IS NULL THROW 50010, N'Thiếu Mã phòng.', 1;
 SET @maPhong = LTRIM(RTRIM(@maPhong));
 SET @maPhong = UPPER(@maPhong);
 IF LEN(@maPhong) = 0 OR LEN(@maPhong) > 10 OR @maPhong COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%' THROW 50010, N'Mã phòng không hợp lệ.', 1;
 IF @tenPhong IS NULL THROW 50010, N'Thiếu Tên phòng.', 1;
 SET @tenPhong = LTRIM(RTRIM(@tenPhong));
 IF LEN(@tenPhong) = 0 OR LEN(@tenPhong) > 50 THROW 50010, N'Tên phòng không hợp lệ.', 1;
 IF @sucChua IS NULL THROW 50010, N'Thiếu Sức chứa.', 1;
 IF @sucChua < 1 OR @sucChua > 32767 OR @sucChua <> FLOOR(@sucChua) THROW 50010, N'Sức chứa không hợp lệ.', 1;
 IF @loaiPhong IS NULL THROW 50010, N'Thiếu Loại phòng.', 1;
 SET @loaiPhong = LTRIM(RTRIM(@loaiPhong));
 IF LEN(@loaiPhong) = 0 OR @loaiPhong NOT IN (N'LY_THUYET', N'THUC_HANH') THROW 50010, N'Loại phòng không hợp lệ.', 1;
 BEGIN TRY

  UPDATE dbo.PhongHoc SET tenPhong=@tenPhong, sucChua=@sucChua, loaiPhong=@loaiPhong WHERE maPhong=@maPhong;

  IF @@ROWCOUNT=0 THROW 50013, N'Không tìm thấy dữ liệu cần sửa.', 1;

 END TRY
 BEGIN CATCH
  IF ERROR_NUMBER() IN (2601,2627) THROW 50012, N'Mã đã tồn tại.', 1;
  THROW;
 END CATCH;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_DoiTrangThaiPhongHoc
 @maPhong VARCHAR(10), @trangThai BIT
AS
BEGIN
 SET NOCOUNT ON;
 IF @trangThai IS NULL THROW 50010, N'Trạng thái không hợp lệ.', 1;
 UPDATE dbo.PhongHoc SET trangThai=@trangThai WHERE maPhong=@maPhong;
 IF @@ROWCOUNT=0 THROW 50013, N'Không tìm thấy dữ liệu cần sửa.', 1;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_LayDanhSachMonHoc
AS
BEGIN
 SET NOCOUNT ON;
 SELECT maMonHoc, tenMonHoc, soTinChi, soTiet, tyLeQuaTrinh, tyLeCuoiKy, maKhoa, trangThai FROM dbo.MonHoc ORDER BY maMonHoc;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_ThemMonHoc
 @maMonHoc NVARCHAR(4000),
 @tenMonHoc NVARCHAR(4000),
 @soTinChi DECIMAL(18,4),
 @soTiet DECIMAL(18,4),
 @tyLeQuaTrinh DECIMAL(18,4),
 @tyLeCuoiKy DECIMAL(18,4),
 @maKhoa NVARCHAR(4000)
AS
BEGIN
 SET NOCOUNT ON;
 SET XACT_ABORT ON;
 IF @maMonHoc IS NULL THROW 50010, N'Thiếu Mã môn học.', 1;
 SET @maMonHoc = LTRIM(RTRIM(@maMonHoc));
 SET @maMonHoc = UPPER(@maMonHoc);
 IF LEN(@maMonHoc) = 0 OR LEN(@maMonHoc) > 10 OR @maMonHoc COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%' THROW 50010, N'Mã môn học không hợp lệ.', 1;
 IF @tenMonHoc IS NULL THROW 50010, N'Thiếu Tên môn học.', 1;
 SET @tenMonHoc = LTRIM(RTRIM(@tenMonHoc));
 IF LEN(@tenMonHoc) = 0 OR LEN(@tenMonHoc) > 150 THROW 50010, N'Tên môn học không hợp lệ.', 1;
 IF @soTinChi IS NULL THROW 50010, N'Thiếu Số tín chỉ.', 1;
 IF @soTinChi < 1 OR @soTinChi > 255 OR @soTinChi <> FLOOR(@soTinChi) THROW 50010, N'Số tín chỉ không hợp lệ.', 1;
 IF @soTiet IS NULL THROW 50010, N'Thiếu Số tiết.', 1;
 IF @soTiet < 1 OR @soTiet > 32767 OR @soTiet <> FLOOR(@soTiet) THROW 50010, N'Số tiết không hợp lệ.', 1;
 IF @tyLeQuaTrinh IS NULL THROW 50010, N'Thiếu Tỷ lệ quá trình.', 1;
 IF @tyLeQuaTrinh < 0 OR @tyLeQuaTrinh > 1 OR @tyLeQuaTrinh <> ROUND(@tyLeQuaTrinh,2) THROW 50010, N'Tỷ lệ quá trình không hợp lệ.', 1;
 IF @tyLeCuoiKy IS NULL THROW 50010, N'Thiếu Tỷ lệ cuối kỳ.', 1;
 IF @tyLeCuoiKy < 0 OR @tyLeCuoiKy > 1 OR @tyLeCuoiKy <> ROUND(@tyLeCuoiKy,2) THROW 50010, N'Tỷ lệ cuối kỳ không hợp lệ.', 1;
 IF @maKhoa IS NULL THROW 50010, N'Thiếu Khoa quản lý.', 1;
 SET @maKhoa = LTRIM(RTRIM(@maKhoa));
 SET @maKhoa = UPPER(@maKhoa);
 IF LEN(@maKhoa) = 0 OR LEN(@maKhoa) > 10 OR @maKhoa COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%' THROW 50010, N'Khoa quản lý không hợp lệ.', 1;
 IF @tyLeQuaTrinh + @tyLeCuoiKy <> 1 THROW 50010, N'Tổng tỷ lệ điểm phải bằng 1.', 1;
 IF NOT EXISTS (SELECT 1 FROM dbo.Khoa WHERE maKhoa=@maKhoa AND trangThai=1) THROW 50010, N'Khoa không tồn tại hoặc đã ngừng hoạt động.', 1;
 BEGIN TRY

  INSERT INTO dbo.MonHoc (maMonHoc, tenMonHoc, soTinChi, soTiet, tyLeQuaTrinh, tyLeCuoiKy, maKhoa) VALUES (@maMonHoc, @tenMonHoc, @soTinChi, @soTiet, @tyLeQuaTrinh, @tyLeCuoiKy, @maKhoa);

 END TRY
 BEGIN CATCH
  IF ERROR_NUMBER() IN (2601,2627) THROW 50012, N'Mã đã tồn tại.', 1;
  THROW;
 END CATCH;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_SuaMonHoc
 @maMonHoc NVARCHAR(4000),
 @tenMonHoc NVARCHAR(4000),
 @soTinChi DECIMAL(18,4),
 @soTiet DECIMAL(18,4),
 @tyLeQuaTrinh DECIMAL(18,4),
 @tyLeCuoiKy DECIMAL(18,4),
 @maKhoa NVARCHAR(4000)
AS
BEGIN
 SET NOCOUNT ON;
 SET XACT_ABORT ON;
 IF @maMonHoc IS NULL THROW 50010, N'Thiếu Mã môn học.', 1;
 SET @maMonHoc = LTRIM(RTRIM(@maMonHoc));
 SET @maMonHoc = UPPER(@maMonHoc);
 IF LEN(@maMonHoc) = 0 OR LEN(@maMonHoc) > 10 OR @maMonHoc COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%' THROW 50010, N'Mã môn học không hợp lệ.', 1;
 IF @tenMonHoc IS NULL THROW 50010, N'Thiếu Tên môn học.', 1;
 SET @tenMonHoc = LTRIM(RTRIM(@tenMonHoc));
 IF LEN(@tenMonHoc) = 0 OR LEN(@tenMonHoc) > 150 THROW 50010, N'Tên môn học không hợp lệ.', 1;
 IF @soTinChi IS NULL THROW 50010, N'Thiếu Số tín chỉ.', 1;
 IF @soTinChi < 1 OR @soTinChi > 255 OR @soTinChi <> FLOOR(@soTinChi) THROW 50010, N'Số tín chỉ không hợp lệ.', 1;
 IF @soTiet IS NULL THROW 50010, N'Thiếu Số tiết.', 1;
 IF @soTiet < 1 OR @soTiet > 32767 OR @soTiet <> FLOOR(@soTiet) THROW 50010, N'Số tiết không hợp lệ.', 1;
 IF @tyLeQuaTrinh IS NULL THROW 50010, N'Thiếu Tỷ lệ quá trình.', 1;
 IF @tyLeQuaTrinh < 0 OR @tyLeQuaTrinh > 1 OR @tyLeQuaTrinh <> ROUND(@tyLeQuaTrinh,2) THROW 50010, N'Tỷ lệ quá trình không hợp lệ.', 1;
 IF @tyLeCuoiKy IS NULL THROW 50010, N'Thiếu Tỷ lệ cuối kỳ.', 1;
 IF @tyLeCuoiKy < 0 OR @tyLeCuoiKy > 1 OR @tyLeCuoiKy <> ROUND(@tyLeCuoiKy,2) THROW 50010, N'Tỷ lệ cuối kỳ không hợp lệ.', 1;
 IF @maKhoa IS NULL THROW 50010, N'Thiếu Khoa quản lý.', 1;
 SET @maKhoa = LTRIM(RTRIM(@maKhoa));
 SET @maKhoa = UPPER(@maKhoa);
 IF LEN(@maKhoa) = 0 OR LEN(@maKhoa) > 10 OR @maKhoa COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%' THROW 50010, N'Khoa quản lý không hợp lệ.', 1;
 IF @tyLeQuaTrinh + @tyLeCuoiKy <> 1 THROW 50010, N'Tổng tỷ lệ điểm phải bằng 1.', 1;
 IF NOT EXISTS (SELECT 1 FROM dbo.Khoa WHERE maKhoa=@maKhoa AND trangThai=1) THROW 50010, N'Khoa không tồn tại hoặc đã ngừng hoạt động.', 1;
 BEGIN TRY

  UPDATE dbo.MonHoc SET tenMonHoc=@tenMonHoc, soTinChi=@soTinChi, soTiet=@soTiet, tyLeQuaTrinh=@tyLeQuaTrinh, tyLeCuoiKy=@tyLeCuoiKy, maKhoa=@maKhoa WHERE maMonHoc=@maMonHoc;

  IF @@ROWCOUNT=0 THROW 50013, N'Không tìm thấy dữ liệu cần sửa.', 1;

 END TRY
 BEGIN CATCH
  IF ERROR_NUMBER() IN (2601,2627) THROW 50012, N'Mã đã tồn tại.', 1;
  THROW;
 END CATCH;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_DoiTrangThaiMonHoc
 @maMonHoc VARCHAR(10), @trangThai BIT
AS
BEGIN
 SET NOCOUNT ON;
 IF @trangThai IS NULL THROW 50010, N'Trạng thái không hợp lệ.', 1;
 UPDATE dbo.MonHoc SET trangThai=@trangThai WHERE maMonHoc=@maMonHoc;
 IF @@ROWCOUNT=0 THROW 50013, N'Không tìm thấy dữ liệu cần sửa.', 1;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_LayDanhSachHocKy
AS
BEGIN
 SET NOCOUNT ON;
 SELECT maHocKy, tenHocKy, namHoc, CONVERT(VARCHAR(33), ngayBatDau, 126) AS ngayBatDau, CONVERT(VARCHAR(33), ngayKetThuc, 126) AS ngayKetThuc, CONVERT(VARCHAR(33), dangKyTu, 126) AS dangKyTu, CONVERT(VARCHAR(33), dangKyDen, 126) AS dangKyDen, CONVERT(VARCHAR(33), danhGiaTu, 126) AS danhGiaTu, CONVERT(VARCHAR(33), danhGiaDen, 126) AS danhGiaDen FROM dbo.HocKy ORDER BY maHocKy;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_ThemHocKy
 @maHocKy NVARCHAR(4000),
 @tenHocKy NVARCHAR(4000),
 @namHoc NVARCHAR(4000),
 @ngayBatDau NVARCHAR(4000),
 @ngayKetThuc NVARCHAR(4000),
 @dangKyTu NVARCHAR(4000),
 @dangKyDen NVARCHAR(4000),
 @danhGiaTu NVARCHAR(4000),
 @danhGiaDen NVARCHAR(4000)
AS
BEGIN
 SET NOCOUNT ON;
 SET XACT_ABORT ON;
 IF @maHocKy IS NULL THROW 50010, N'Thiếu Mã học kỳ.', 1;
 SET @maHocKy = LTRIM(RTRIM(@maHocKy));
 SET @maHocKy = UPPER(@maHocKy);
 IF LEN(@maHocKy) = 0 OR LEN(@maHocKy) > 10 OR @maHocKy COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%' THROW 50010, N'Mã học kỳ không hợp lệ.', 1;
 IF @tenHocKy IS NULL THROW 50010, N'Thiếu Tên học kỳ.', 1;
 SET @tenHocKy = LTRIM(RTRIM(@tenHocKy));
 IF LEN(@tenHocKy) = 0 OR LEN(@tenHocKy) > 50 THROW 50010, N'Tên học kỳ không hợp lệ.', 1;
 IF @namHoc IS NULL THROW 50010, N'Thiếu Năm học.', 1;
 SET @namHoc = LTRIM(RTRIM(@namHoc));
 IF LEN(@namHoc) = 0 OR LEN(@namHoc) > 9 OR LEN(@namHoc) <> 9 OR @namHoc COLLATE Latin1_General_100_BIN2 NOT LIKE '[0-9][0-9][0-9][0-9]-[0-9][0-9][0-9][0-9]' OR TRY_CONVERT(INT, LEFT(@namHoc,4)) < 1900 OR TRY_CONVERT(INT, RIGHT(@namHoc,4)) <> TRY_CONVERT(INT, LEFT(@namHoc,4)) + 1 THROW 50010, N'Năm học không hợp lệ.', 1;
 IF @ngayBatDau IS NULL THROW 50010, N'Thiếu Ngày bắt đầu.', 1;
 SET @ngayBatDau = LTRIM(RTRIM(@ngayBatDau));
 IF LEN(@ngayBatDau) = 0 OR TRY_CONVERT(DATE, @ngayBatDau, 126) IS NULL THROW 50010, N'Ngày bắt đầu không hợp lệ.', 1;
 IF @ngayKetThuc IS NULL THROW 50010, N'Thiếu Ngày kết thúc.', 1;
 SET @ngayKetThuc = LTRIM(RTRIM(@ngayKetThuc));
 IF LEN(@ngayKetThuc) = 0 OR TRY_CONVERT(DATE, @ngayKetThuc, 126) IS NULL THROW 50010, N'Ngày kết thúc không hợp lệ.', 1;
 IF @dangKyTu IS NULL THROW 50010, N'Thiếu Mở đăng ký.', 1;
 SET @dangKyTu = LTRIM(RTRIM(@dangKyTu));
 IF LEN(@dangKyTu) = 0 OR TRY_CONVERT(DATETIME2, @dangKyTu, 126) IS NULL THROW 50010, N'Mở đăng ký không hợp lệ.', 1;
 IF @dangKyDen IS NULL THROW 50010, N'Thiếu Đóng đăng ký.', 1;
 SET @dangKyDen = LTRIM(RTRIM(@dangKyDen));
 IF LEN(@dangKyDen) = 0 OR TRY_CONVERT(DATETIME2, @dangKyDen, 126) IS NULL THROW 50010, N'Đóng đăng ký không hợp lệ.', 1;
 IF @danhGiaTu IS NULL THROW 50010, N'Thiếu Mở đánh giá.', 1;
 SET @danhGiaTu = LTRIM(RTRIM(@danhGiaTu));
 IF LEN(@danhGiaTu) = 0 OR TRY_CONVERT(DATETIME2, @danhGiaTu, 126) IS NULL THROW 50010, N'Mở đánh giá không hợp lệ.', 1;
 IF @danhGiaDen IS NULL THROW 50010, N'Thiếu Đóng đánh giá.', 1;
 SET @danhGiaDen = LTRIM(RTRIM(@danhGiaDen));
 IF LEN(@danhGiaDen) = 0 OR TRY_CONVERT(DATETIME2, @danhGiaDen, 126) IS NULL THROW 50010, N'Đóng đánh giá không hợp lệ.', 1;
 IF CONVERT(DATETIME2,@ngayBatDau,126) >= CONVERT(DATETIME2,@ngayKetThuc,126) THROW 50010, N'Thời điểm bắt đầu phải trước thời điểm kết thúc.', 1;
 IF CONVERT(DATETIME2,@dangKyTu,126) >= CONVERT(DATETIME2,@dangKyDen,126) THROW 50010, N'Thời điểm bắt đầu phải trước thời điểm kết thúc.', 1;
 IF CONVERT(DATETIME2,@danhGiaTu,126) >= CONVERT(DATETIME2,@danhGiaDen,126) THROW 50010, N'Thời điểm bắt đầu phải trước thời điểm kết thúc.', 1;
 BEGIN TRY

  INSERT INTO dbo.HocKy (maHocKy, tenHocKy, namHoc, ngayBatDau, ngayKetThuc, dangKyTu, dangKyDen, danhGiaTu, danhGiaDen) VALUES (@maHocKy, @tenHocKy, @namHoc, CONVERT(DATE, @ngayBatDau, 126), CONVERT(DATE, @ngayKetThuc, 126), CONVERT(DATETIME2, @dangKyTu, 126), CONVERT(DATETIME2, @dangKyDen, 126), CONVERT(DATETIME2, @danhGiaTu, 126), CONVERT(DATETIME2, @danhGiaDen, 126));

 END TRY
 BEGIN CATCH
  IF ERROR_NUMBER() IN (2601,2627) THROW 50012, N'Mã đã tồn tại.', 1;
  THROW;
 END CATCH;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_SuaHocKy
 @maHocKy NVARCHAR(4000),
 @tenHocKy NVARCHAR(4000),
 @namHoc NVARCHAR(4000),
 @ngayBatDau NVARCHAR(4000),
 @ngayKetThuc NVARCHAR(4000),
 @dangKyTu NVARCHAR(4000),
 @dangKyDen NVARCHAR(4000),
 @danhGiaTu NVARCHAR(4000),
 @danhGiaDen NVARCHAR(4000)
AS
BEGIN
 SET NOCOUNT ON;
 SET XACT_ABORT ON;
 IF @maHocKy IS NULL THROW 50010, N'Thiếu Mã học kỳ.', 1;
 SET @maHocKy = LTRIM(RTRIM(@maHocKy));
 SET @maHocKy = UPPER(@maHocKy);
 IF LEN(@maHocKy) = 0 OR LEN(@maHocKy) > 10 OR @maHocKy COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%' THROW 50010, N'Mã học kỳ không hợp lệ.', 1;
 IF @tenHocKy IS NULL THROW 50010, N'Thiếu Tên học kỳ.', 1;
 SET @tenHocKy = LTRIM(RTRIM(@tenHocKy));
 IF LEN(@tenHocKy) = 0 OR LEN(@tenHocKy) > 50 THROW 50010, N'Tên học kỳ không hợp lệ.', 1;
 IF @namHoc IS NULL THROW 50010, N'Thiếu Năm học.', 1;
 SET @namHoc = LTRIM(RTRIM(@namHoc));
 IF LEN(@namHoc) = 0 OR LEN(@namHoc) > 9 OR LEN(@namHoc) <> 9 OR @namHoc COLLATE Latin1_General_100_BIN2 NOT LIKE '[0-9][0-9][0-9][0-9]-[0-9][0-9][0-9][0-9]' OR TRY_CONVERT(INT, LEFT(@namHoc,4)) < 1900 OR TRY_CONVERT(INT, RIGHT(@namHoc,4)) <> TRY_CONVERT(INT, LEFT(@namHoc,4)) + 1 THROW 50010, N'Năm học không hợp lệ.', 1;
 IF @ngayBatDau IS NULL THROW 50010, N'Thiếu Ngày bắt đầu.', 1;
 SET @ngayBatDau = LTRIM(RTRIM(@ngayBatDau));
 IF LEN(@ngayBatDau) = 0 OR TRY_CONVERT(DATE, @ngayBatDau, 126) IS NULL THROW 50010, N'Ngày bắt đầu không hợp lệ.', 1;
 IF @ngayKetThuc IS NULL THROW 50010, N'Thiếu Ngày kết thúc.', 1;
 SET @ngayKetThuc = LTRIM(RTRIM(@ngayKetThuc));
 IF LEN(@ngayKetThuc) = 0 OR TRY_CONVERT(DATE, @ngayKetThuc, 126) IS NULL THROW 50010, N'Ngày kết thúc không hợp lệ.', 1;
 IF @dangKyTu IS NULL THROW 50010, N'Thiếu Mở đăng ký.', 1;
 SET @dangKyTu = LTRIM(RTRIM(@dangKyTu));
 IF LEN(@dangKyTu) = 0 OR TRY_CONVERT(DATETIME2, @dangKyTu, 126) IS NULL THROW 50010, N'Mở đăng ký không hợp lệ.', 1;
 IF @dangKyDen IS NULL THROW 50010, N'Thiếu Đóng đăng ký.', 1;
 SET @dangKyDen = LTRIM(RTRIM(@dangKyDen));
 IF LEN(@dangKyDen) = 0 OR TRY_CONVERT(DATETIME2, @dangKyDen, 126) IS NULL THROW 50010, N'Đóng đăng ký không hợp lệ.', 1;
 IF @danhGiaTu IS NULL THROW 50010, N'Thiếu Mở đánh giá.', 1;
 SET @danhGiaTu = LTRIM(RTRIM(@danhGiaTu));
 IF LEN(@danhGiaTu) = 0 OR TRY_CONVERT(DATETIME2, @danhGiaTu, 126) IS NULL THROW 50010, N'Mở đánh giá không hợp lệ.', 1;
 IF @danhGiaDen IS NULL THROW 50010, N'Thiếu Đóng đánh giá.', 1;
 SET @danhGiaDen = LTRIM(RTRIM(@danhGiaDen));
 IF LEN(@danhGiaDen) = 0 OR TRY_CONVERT(DATETIME2, @danhGiaDen, 126) IS NULL THROW 50010, N'Đóng đánh giá không hợp lệ.', 1;
 IF CONVERT(DATETIME2,@ngayBatDau,126) >= CONVERT(DATETIME2,@ngayKetThuc,126) THROW 50010, N'Thời điểm bắt đầu phải trước thời điểm kết thúc.', 1;
 IF CONVERT(DATETIME2,@dangKyTu,126) >= CONVERT(DATETIME2,@dangKyDen,126) THROW 50010, N'Thời điểm bắt đầu phải trước thời điểm kết thúc.', 1;
 IF CONVERT(DATETIME2,@danhGiaTu,126) >= CONVERT(DATETIME2,@danhGiaDen,126) THROW 50010, N'Thời điểm bắt đầu phải trước thời điểm kết thúc.', 1;
 BEGIN TRY

  UPDATE dbo.HocKy SET tenHocKy=@tenHocKy, namHoc=@namHoc, ngayBatDau=CONVERT(DATE, @ngayBatDau, 126), ngayKetThuc=CONVERT(DATE, @ngayKetThuc, 126), dangKyTu=CONVERT(DATETIME2, @dangKyTu, 126), dangKyDen=CONVERT(DATETIME2, @dangKyDen, 126), danhGiaTu=CONVERT(DATETIME2, @danhGiaTu, 126), danhGiaDen=CONVERT(DATETIME2, @danhGiaDen, 126) WHERE maHocKy=@maHocKy;

  IF @@ROWCOUNT=0 THROW 50013, N'Không tìm thấy dữ liệu cần sửa.', 1;

 END TRY
 BEGIN CATCH
  IF ERROR_NUMBER() IN (2601,2627) THROW 50012, N'Mã đã tồn tại.', 1;
  THROW;
 END CATCH;
END;
GO
