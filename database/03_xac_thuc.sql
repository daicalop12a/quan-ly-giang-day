-- Chạy trên database hiện tại. Không thêm/xóa bảng, không tạo tài khoản tự động.
USE [QuanLyGiangDay_V2];
GO
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
CREATE OR ALTER PROCEDURE dbo.usp_LayTaiKhoanDangNhap
    @tenDangNhap VARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT maNguoiDung, tenDangNhap, matKhauHash, hoTen, vaiTro, maHoSo, trangThai
    FROM dbo.NguoiDung
    WHERE tenDangNhap = @tenDangNhap;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_LayNguoiDungHienTai
    @maNguoiDung INT
AS
BEGIN
    SET NOCOUNT ON;
    -- Chỉ backend nhận hash; API loại bỏ cột này trước khi trả cho trình duyệt.
    SELECT maNguoiDung, tenDangNhap, matKhauHash, hoTen, vaiTro, maHoSo, trangThai
    FROM dbo.NguoiDung
    WHERE maNguoiDung = @maNguoiDung;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_DoiMatKhau
    @maNguoiDung INT,
    @matKhauHashCu VARCHAR(255),
    @matKhauHashMoi VARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    IF @matKhauHashMoi IS NULL OR LEN(@matKhauHashMoi) <> 60
        THROW 50010, N'Hash mật khẩu không hợp lệ.', 1;
    BEGIN TRY
        BEGIN TRAN;
        UPDATE dbo.NguoiDung
        SET matKhauHash = @matKhauHashMoi
        WHERE maNguoiDung = @maNguoiDung AND trangThai = 1
          AND matKhauHash COLLATE Latin1_General_100_BIN2 = @matKhauHashCu COLLATE Latin1_General_100_BIN2;
        IF @@ROWCOUNT = 0
            THROW 50043, N'Tài khoản vừa thay đổi. Hãy đăng nhập lại.', 1;
        COMMIT;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK;
        THROW;
    END CATCH;
END;
GO
-- Chỉ công cụ seed local gọi procedure này, không có API tạo tài khoản demo.
CREATE OR ALTER PROCEDURE dbo.usp_TaoTaiKhoanDemo
    @tenDangNhap VARCHAR(50),
    @matKhauHash VARCHAR(255),
    @vaiTro VARCHAR(20),
    @datLaiMatKhau BIT = 0
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    IF @vaiTro IS NULL OR @tenDangNhap IS NULL OR NOT (
        (@tenDangNhap = 'demo_quantri' AND @vaiTro = 'QTV') OR
        (@tenDangNhap = 'demo_canbo' AND @vaiTro = 'CANBO') OR
        (@tenDangNhap = 'demo_giangvien' AND @vaiTro = 'GIANGVIEN') OR
        (@tenDangNhap = 'demo_sinhvien' AND @vaiTro = 'SINHVIEN')
    ) THROW 50010, N'Chỉ cho phép bốn tài khoản demo định sẵn.', 1;
    IF @matKhauHash IS NULL OR LEN(@matKhauHash) <> 60
        THROW 50010, N'Hash mật khẩu không hợp lệ.', 1;
    BEGIN TRY
        BEGIN TRAN;
        IF EXISTS (SELECT 1 FROM dbo.NguoiDung WITH (UPDLOCK, HOLDLOCK) WHERE tenDangNhap=@tenDangNhap)
        BEGIN
            IF @datLaiMatKhau = 1
            BEGIN
                -- Chỉ đặt lại tài khoản đúng vai trò demo, không đổi hồ sơ/trạng thái.
                IF NOT EXISTS (SELECT 1 FROM dbo.NguoiDung WHERE tenDangNhap=@tenDangNhap AND vaiTro=@vaiTro)
                    THROW 50010, N'Tài khoản trùng tên nhưng khác vai trò demo. Dừng để bảo vệ dữ liệu.', 1;
                UPDATE dbo.NguoiDung SET matKhauHash=@matKhauHash WHERE tenDangNhap=@tenDangNhap;
            END;
            COMMIT;
            SELECT @datLaiMatKhau AS daTao;
            RETURN;
        END;
        DECLARE @laHoSo BIT = CASE WHEN @vaiTro IN ('GIANGVIEN','SINHVIEN') THEN 1 ELSE 0 END;
        IF @laHoSo = 1 AND NOT EXISTS (SELECT 1 FROM dbo.Khoa WITH (UPDLOCK,HOLDLOCK) WHERE maKhoa='DEMO')
            INSERT dbo.Khoa(maKhoa,tenKhoa,trangThai) VALUES('DEMO',N'Khoa kiểm thử',1);
        INSERT dbo.NguoiDung(tenDangNhap,matKhauHash,hoTen,email,vaiTro,maHoSo,maKhoa,lopSinhHoat,namNhapHoc,trangThai)
        VALUES(@tenDangNhap,@matKhauHash,
            CASE @vaiTro WHEN 'QTV' THEN N'Quản trị thử nghiệm' WHEN 'CANBO' THEN N'Cán bộ thử nghiệm' WHEN 'GIANGVIEN' THEN N'Giảng viên thử nghiệm' ELSE N'Sinh viên thử nghiệm' END,
            @tenDangNhap+'@example.invalid',@vaiTro,
            CASE @vaiTro WHEN 'GIANGVIEN' THEN 'DEMO_GV' WHEN 'SINHVIEN' THEN 'DEMO_SV' ELSE NULL END,
            CASE WHEN @laHoSo=1 THEN 'DEMO' ELSE NULL END,
            CASE WHEN @vaiTro='SINHVIEN' THEN 'DEMO' ELSE NULL END,
            CASE WHEN @vaiTro='SINHVIEN' THEN 2026 ELSE NULL END,1);
        COMMIT;
        SELECT CAST(1 AS BIT) AS daTao;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK;
        THROW;
    END CATCH;
END;
GO
