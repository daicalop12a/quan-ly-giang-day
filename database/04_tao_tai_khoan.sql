-- Bổ sung chức năng tạo và xem tài khoản cho quản trị viên.
-- Không thêm/xóa bảng, không tự tạo dữ liệu, không sửa tài khoản hiện có.
USE [QuanLyGiangDay_V2];
GO
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
CREATE OR ALTER PROCEDURE dbo.usp_LayKhoaTaoTaiKhoan
    @maNguoiThucHien INT
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (SELECT 1 FROM dbo.NguoiDung WHERE maNguoiDung=@maNguoiThucHien AND vaiTro='QTV' AND trangThai=1)
        THROW 50072, N'Chỉ quản trị viên đang hoạt động được quản lý tài khoản.', 1;
    SELECT maKhoa, tenKhoa FROM dbo.Khoa WHERE trangThai=1 ORDER BY tenKhoa,maKhoa;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_LayDanhSachNguoiDung
    @maNguoiThucHien INT,
    @tuKhoa NVARCHAR(100) = N'',
    @vaiTro VARCHAR(20) = NULL,
    @trang INT = 1,
    @kichThuocTrang INT = 10
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (SELECT 1 FROM dbo.NguoiDung WHERE maNguoiDung=@maNguoiThucHien AND vaiTro='QTV' AND trangThai=1)
        THROW 50072, N'Chỉ quản trị viên đang hoạt động được quản lý tài khoản.', 1;
    IF @trang IS NULL OR @trang < 1 OR @trang > 1000000 OR @kichThuocTrang IS NULL OR @kichThuocTrang < 1 OR @kichThuocTrang > 50
        THROW 50070, N'Tham số phân trang không hợp lệ.', 1;
    IF @vaiTro IS NOT NULL AND @vaiTro NOT IN ('QTV','CANBO','GIANGVIEN','SINHVIEN')
        THROW 50070, N'Vai trò lọc không hợp lệ.', 1;
    SET @tuKhoa = LTRIM(RTRIM(COALESCE(@tuKhoa,N'')));
    SELECT COUNT(*) AS tongSo FROM dbo.NguoiDung
    WHERE (@vaiTro IS NULL OR vaiTro=@vaiTro)
      AND (@tuKhoa=N'' OR CHARINDEX(@tuKhoa,tenDangNhap)>0 OR CHARINDEX(@tuKhoa,hoTen)>0 OR CHARINDEX(@tuKhoa,email)>0 OR CHARINDEX(@tuKhoa,maHoSo)>0);
    SELECT nd.maNguoiDung,nd.tenDangNhap,nd.hoTen,nd.email,nd.soDienThoai,nd.vaiTro,
           nd.maHoSo,nd.maKhoa,k.tenKhoa,nd.lopSinhHoat,nd.namNhapHoc,nd.hocVi,
           nd.chuyenMon,nd.trangThai,nd.ngayTao
    FROM dbo.NguoiDung AS nd LEFT JOIN dbo.Khoa AS k ON k.maKhoa=nd.maKhoa
    WHERE (@vaiTro IS NULL OR nd.vaiTro=@vaiTro)
      AND (@tuKhoa=N'' OR CHARINDEX(@tuKhoa,nd.tenDangNhap)>0 OR CHARINDEX(@tuKhoa,nd.hoTen)>0 OR CHARINDEX(@tuKhoa,nd.email)>0 OR CHARINDEX(@tuKhoa,nd.maHoSo)>0)
    ORDER BY nd.ngayTao DESC,nd.maNguoiDung DESC
    OFFSET ((@trang-1)*@kichThuocTrang) ROWS FETCH NEXT @kichThuocTrang ROWS ONLY;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_TaoTaiKhoan
    @maNguoiThucHien INT,
    @tenDangNhap NVARCHAR(4000),
    @matKhauHash VARCHAR(255),
    @hoTen NVARCHAR(4000),
    @email NVARCHAR(4000),
    @vaiTro NVARCHAR(4000),
    @soDienThoai NVARCHAR(4000) = NULL,
    @maHoSo NVARCHAR(4000) = NULL,
    @maKhoa NVARCHAR(4000) = NULL,
    @lopSinhHoat NVARCHAR(4000) = NULL,
    @namNhapHoc INT = NULL,
    @hocVi NVARCHAR(4000) = NULL,
    @chuyenMon NVARCHAR(4000) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    SET @tenDangNhap=LOWER(LTRIM(RTRIM(@tenDangNhap)));
    SET @hoTen=LTRIM(RTRIM(@hoTen));
    SET @email=LOWER(LTRIM(RTRIM(@email)));
    SET @soDienThoai=NULLIF(LTRIM(RTRIM(@soDienThoai)),N'');
    SET @maHoSo=UPPER(NULLIF(LTRIM(RTRIM(@maHoSo)),N''));
    SET @maKhoa=UPPER(NULLIF(LTRIM(RTRIM(@maKhoa)),N''));
    SET @lopSinhHoat=NULLIF(LTRIM(RTRIM(@lopSinhHoat)),N'');
    SET @hocVi=NULLIF(LTRIM(RTRIM(@hocVi)),N'');
    SET @chuyenMon=NULLIF(LTRIM(RTRIM(@chuyenMon)),N'');
    IF @tenDangNhap IS NULL OR LEN(@tenDangNhap)<3 OR LEN(@tenDangNhap)>50 OR @tenDangNhap COLLATE Latin1_General_100_BIN2 LIKE N'%[^a-z0-9_.-]%'
        THROW 50070, N'Tên đăng nhập không hợp lệ.', 1;
    IF @hoTen IS NULL OR LEN(@hoTen)=0 OR LEN(@hoTen)>100
        THROW 50070, N'Họ tên cần từ 1 đến 100 ký tự.', 1;
    IF @email IS NULL OR LEN(@email)>100 OR @email NOT LIKE N'%_@_%._%' OR @email LIKE N'% %' OR @email COLLATE Latin1_General_100_BIN2 LIKE N'%[^!-~]%'
        THROW 50070, N'Email không hợp lệ.', 1;
    IF @soDienThoai IS NOT NULL AND LEN(@soDienThoai)>15
        THROW 50070, N'Số điện thoại tối đa 15 ký tự.', 1;
    IF @vaiTro IS NULL OR @vaiTro NOT IN ('QTV','CANBO','GIANGVIEN','SINHVIEN')
        THROW 50070, N'Vai trò không hợp lệ.', 1;
    IF @matKhauHash IS NULL OR LEN(@matKhauHash)<>60 OR @matKhauHash NOT LIKE '$2[aby]$[0-9][0-9]$%'
        THROW 50070, N'Mật khẩu phải được backend băm bằng bcrypt.', 1;
    IF @vaiTro IN ('GIANGVIEN','SINHVIEN')
    BEGIN
        IF @maHoSo IS NULL OR LEN(@maHoSo)>12 OR @maHoSo COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%'
            THROW 50070, N'Mã hồ sơ không hợp lệ.', 1;
        IF @maKhoa IS NULL OR LEN(@maKhoa)>10 OR @maKhoa COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%'
            THROW 50070, N'Khoa không hợp lệ.', 1;
        IF @vaiTro='SINHVIEN' AND (@lopSinhHoat IS NULL OR LEN(@lopSinhHoat)>20 OR @lopSinhHoat COLLATE Latin1_General_100_BIN2 LIKE N'%[^ -~]%' OR @namNhapHoc IS NULL OR @namNhapHoc<1900 OR @namNhapHoc>9999 OR @hocVi IS NOT NULL OR @chuyenMon IS NOT NULL)
            THROW 50070, N'Hồ sơ sinh viên cần lớp sinh hoạt, năm nhập học và không dùng học vị/chuyên môn.', 1;
        IF @vaiTro='GIANGVIEN' AND (@lopSinhHoat IS NOT NULL OR @namNhapHoc IS NOT NULL OR LEN(@hocVi)>50 OR LEN(@chuyenMon)>100)
            THROW 50070, N'Hồ sơ giảng viên không hợp lệ.', 1;
    END
    ELSE IF @maHoSo IS NOT NULL OR @maKhoa IS NOT NULL OR @lopSinhHoat IS NOT NULL OR @namNhapHoc IS NOT NULL OR @hocVi IS NOT NULL OR @chuyenMon IS NOT NULL
        THROW 50070, N'Cán bộ và quản trị viên không dùng hồ sơ giảng viên/sinh viên.', 1;
    BEGIN TRY
        BEGIN TRAN;
        IF NOT EXISTS (SELECT 1 FROM dbo.NguoiDung WITH (UPDLOCK,HOLDLOCK) WHERE maNguoiDung=@maNguoiThucHien AND vaiTro='QTV' AND trangThai=1)
            THROW 50072, N'Chỉ quản trị viên đang hoạt động được tạo tài khoản.', 1;
        IF @vaiTro IN ('GIANGVIEN','SINHVIEN') AND NOT EXISTS (SELECT 1 FROM dbo.Khoa WITH (UPDLOCK,HOLDLOCK) WHERE maKhoa=@maKhoa AND trangThai=1)
            THROW 50073, N'Khoa không tồn tại hoặc đã ngừng hoạt động.', 1;
        INSERT dbo.NguoiDung(tenDangNhap,matKhauHash,hoTen,email,soDienThoai,vaiTro,maHoSo,maKhoa,lopSinhHoat,namNhapHoc,hocVi,chuyenMon,trangThai)
        VALUES(@tenDangNhap,@matKhauHash,@hoTen,@email,@soDienThoai,@vaiTro,@maHoSo,@maKhoa,@lopSinhHoat,@namNhapHoc,@hocVi,@chuyenMon,1);
        DECLARE @maMoi INT=CAST(SCOPE_IDENTITY() AS INT);
        COMMIT;
        SELECT @maMoi AS maNguoiDung;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT>0 ROLLBACK;
        IF ERROR_NUMBER() IN (2601,2627)
            THROW 50071, N'Tên đăng nhập, email hoặc mã hồ sơ đã tồn tại.', 1;
        THROW;
    END CATCH;
END;
GO
