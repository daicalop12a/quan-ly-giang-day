USE [QuanLyGiangDay_V2];
GO
SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE OR ALTER PROCEDURE dbo.usp_XemTaiKhoan @maNguoiThucHien INT,@duLieu NVARCHAR(MAX)=N'{}' AS
BEGIN
 SET NOCOUNT ON;
 IF NOT EXISTS(SELECT 1 FROM dbo.NguoiDung WHERE maNguoiDung=@maNguoiThucHien AND vaiTro='QTV' AND trangThai=1) THROW 50103,N'Chỉ quản trị được xem tài khoản.',1;
 SELECT maNguoiDung,tenDangNhap,hoTen,email,soDienThoai,vaiTro,maHoSo,maKhoa,lopSinhHoat,namNhapHoc,hocVi,chuyenMon,trangThai FROM dbo.NguoiDung ORDER BY maNguoiDung;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_XemCaNhan @maNguoiThucHien INT,@duLieu NVARCHAR(MAX)=N'{}' AS
BEGIN
 SET NOCOUNT ON;
 SELECT maNguoiDung,tenDangNhap,hoTen,email,soDienThoai,vaiTro,maHoSo,maKhoa,lopSinhHoat,namNhapHoc,hocVi,chuyenMon FROM dbo.NguoiDung WHERE maNguoiDung=@maNguoiThucHien AND trangThai=1;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_GhiCaNhan @maNguoiThucHien INT,@thaoTac VARCHAR(30),@duLieu NVARCHAR(MAX) AS
BEGIN
 SET NOCOUNT ON;SET XACT_ABORT ON;
 IF @thaoTac<>'sua' OR ISNULL(ISJSON(@duLieu),0)<>1 THROW 50100,N'Dữ liệu không hợp lệ.',1;
 DECLARE @ten NVARCHAR(4000)=JSON_VALUE(@duLieu,'$.hoTen'),@email NVARCHAR(4000)=LOWER(JSON_VALUE(@duLieu,'$.email')),@sdt NVARCHAR(4000)=NULLIF(JSON_VALUE(@duLieu,'$.soDienThoai'),N'');
 IF @ten IS NULL OR LEN(LTRIM(RTRIM(@ten))) NOT BETWEEN 1 AND 100 OR @email IS NULL OR LEN(@email)>100 OR @email NOT LIKE N'%_@_%._%' OR @email LIKE N'% %' OR @email COLLATE Latin1_General_100_BIN2 LIKE N'%[^ -~]%' OR LEN(@sdt)>15 THROW 50100,N'Họ tên, email hoặc số điện thoại không hợp lệ.',1;
 BEGIN TRY
 BEGIN TRANSACTION;
 UPDATE dbo.NguoiDung SET hoTen=LTRIM(RTRIM(@ten)),email=@email,soDienThoai=@sdt WHERE maNguoiDung=@maNguoiThucHien AND trangThai=1;
 IF @@ROWCOUNT=0 THROW 50103,N'Tài khoản không hoạt động.',1;
 COMMIT;
 END TRY BEGIN CATCH IF XACT_STATE()<>0 ROLLBACK;THROW;END CATCH;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_GhiTaiKhoan @maNguoiThucHien INT,@thaoTac VARCHAR(30),@duLieu NVARCHAR(MAX) AS
BEGIN
 SET NOCOUNT ON;SET XACT_ABORT ON;
 IF ISNULL(ISJSON(@duLieu),0)<>1 THROW 50100,N'Dữ liệu không hợp lệ.',1;
 BEGIN TRY
 BEGIN TRANSACTION;
 DECLARE @lock INT;
 EXEC @lock=sys.sp_getapplock @Resource=N'QLGD_QuanLyTaiKhoan',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
 IF @lock<0 THROW 50109,N'Tài khoản đang được xử lý.',1;
 IF NOT EXISTS(SELECT 1 FROM dbo.NguoiDung WITH(UPDLOCK,HOLDLOCK) WHERE maNguoiDung=@maNguoiThucHien AND vaiTro='QTV' AND trangThai=1) THROW 50103,N'Chỉ quản trị được quản lý tài khoản.',1;
 DECLARE @id INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maNguoiDung')),@roleCu VARCHAR(20),@role NVARCHAR(4000)=JSON_VALUE(@duLieu,'$.vaiTro');
 SELECT @roleCu=vaiTro FROM dbo.NguoiDung WITH(UPDLOCK,HOLDLOCK) WHERE maNguoiDung=@id;
 IF @roleCu IS NULL THROW 50104,N'Không tìm thấy tài khoản.',1;
 IF @thaoTac='trang-thai'
 BEGIN
  DECLARE @tt BIT=CASE JSON_VALUE(@duLieu,'$.trangThai') WHEN 'true' THEN 1 WHEN 'false' THEN 0 END;
  IF @tt IS NULL THROW 50100,N'Trạng thái không hợp lệ.',1;
  IF @id=@maNguoiThucHien AND @tt=0 THROW 50109,N'Không tự khóa tài khoản đang đăng nhập.',1;
  UPDATE dbo.NguoiDung SET trangThai=@tt WHERE maNguoiDung=@id;
 END
 ELSE IF @thaoTac='dat-lai-mat-khau'
 BEGIN
  DECLARE @hash VARCHAR(255)=JSON_VALUE(@duLieu,'$.matKhauHash');
  IF @hash IS NULL OR LEN(@hash)<>60 OR LEFT(@hash,4) NOT IN ('$2a$','$2b$','$2y$') THROW 50100,N'Mật khẩu không hợp lệ.',1;
  UPDATE dbo.NguoiDung SET matKhauHash=@hash WHERE maNguoiDung=@id;
 END
 ELSE IF @thaoTac='sua'
 BEGIN
  IF @role IS NULL OR @role NOT IN ('QTV','CANBO','GIANGVIEN','SINHVIEN') THROW 50100,N'Vai trò không hợp lệ.',1;
  IF @role<>@roleCu
  BEGIN
   IF @id=@maNguoiThucHien THROW 50109,N'Không tự đổi vai trò tài khoản đang đăng nhập.',1;
   IF EXISTS(SELECT 1 FROM dbo.LopHocPhan WHERE maGiangVien=@id OR maNguoiPhanCong=@id) OR EXISTS(SELECT 1 FROM dbo.DangKyHoc WHERE maSinhVien=@id) OR EXISTS(SELECT 1 FROM dbo.DiemDanh WHERE maSinhVien=@id) OR EXISTS(SELECT 1 FROM dbo.HoatDong WHERE maNguoiTao=@id) OR EXISTS(SELECT 1 FROM dbo.DangKyHoatDong WHERE maNguoiDung=@id) OR EXISTS(SELECT 1 FROM dbo.LichSuSuaDiem WHERE maNguoiSua=@id) THROW 50109,N'Tài khoản đã phát sinh dữ liệu; không đổi vai trò để giữ liên kết nghiệp vụ.',1;
  END;
  DECLARE @ten NVARCHAR(4000)=JSON_VALUE(@duLieu,'$.hoTen'),@email NVARCHAR(4000)=LOWER(JSON_VALUE(@duLieu,'$.email')),@sdt NVARCHAR(4000)=NULLIF(JSON_VALUE(@duLieu,'$.soDienThoai'),N''),@ma NVARCHAR(4000)=NULLIF(UPPER(JSON_VALUE(@duLieu,'$.maHoSo')),N''),@khoa NVARCHAR(4000)=NULLIF(UPPER(JSON_VALUE(@duLieu,'$.maKhoa')),N''),@lop NVARCHAR(4000)=NULLIF(JSON_VALUE(@duLieu,'$.lopSinhHoat'),N''),@nam INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.namNhapHoc')),@hocVi NVARCHAR(4000)=NULLIF(JSON_VALUE(@duLieu,'$.hocVi'),N''),@cm NVARCHAR(4000)=NULLIF(JSON_VALUE(@duLieu,'$.chuyenMon'),N'');
  IF @ten IS NULL OR LEN(LTRIM(RTRIM(@ten))) NOT BETWEEN 1 AND 100 OR @email IS NULL OR LEN(@email)>100 OR @email NOT LIKE N'%_@_%._%' OR @email LIKE N'% %' OR @email COLLATE Latin1_General_100_BIN2 LIKE N'%[^ -~]%' OR LEN(@sdt)>15 OR LEN(@ma)>12 OR LEN(@khoa)>10 OR LEN(@lop)>20 OR LEN(@hocVi)>50 OR LEN(@cm)>100 THROW 50100,N'Thông tin tài khoản không hợp lệ.',1;
  IF @role IN ('SINHVIEN','GIANGVIEN') AND (@ma IS NULL OR @khoa IS NULL OR @ma COLLATE Latin1_General_100_BIN2 LIKE '%[^A-Z0-9_-]%' OR NOT EXISTS(SELECT 1 FROM dbo.Khoa WHERE maKhoa=@khoa)) THROW 50100,N'Cần mã hồ sơ và khoa hợp lệ.',1;
  IF @role='SINHVIEN' AND (@lop IS NULL OR @nam IS NULL OR @nam NOT BETWEEN 1900 AND 9999) THROW 50100,N'Sinh viên cần lớp sinh hoạt và năm nhập học.',1;
  UPDATE dbo.NguoiDung SET hoTen=LTRIM(RTRIM(@ten)),email=@email,soDienThoai=@sdt,vaiTro=@role,
  maHoSo=CASE WHEN @role IN ('SINHVIEN','GIANGVIEN') THEN @ma END,maKhoa=CASE WHEN @role IN ('SINHVIEN','GIANGVIEN') THEN @khoa END,
  lopSinhHoat=CASE WHEN @role='SINHVIEN' THEN @lop END,namNhapHoc=CASE WHEN @role='SINHVIEN' THEN @nam END,
  hocVi=CASE WHEN @role='GIANGVIEN' THEN @hocVi END,chuyenMon=CASE WHEN @role='GIANGVIEN' THEN @cm END WHERE maNguoiDung=@id;
 END ELSE THROW 50100,N'Thao tác không hợp lệ.',1;
 COMMIT;
 END TRY BEGIN CATCH IF XACT_STATE()<>0 ROLLBACK;THROW;END CATCH;
END;
GO
