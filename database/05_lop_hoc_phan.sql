-- Chay sau 02, 03, 04. Chi tao/cap nhat view, procedure va trigger.
-- Khong tao lai bang, khong them du lieu demo, khong doi ten database.
USE [QuanLyGiangDay_V2];
GO
SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE OR ALTER VIEW dbo.vw_LopHocPhanChiTiet
AS
SELECT l.maLopHocPhan,l.maMonHoc,m.tenMonHoc,m.soTinChi,l.maHocKy,h.tenHocKy,h.namHoc,
 l.siSoToiDa,l.trangThai,l.daKhoaDiem,l.maGiangVien,g.hoTen AS tenGiangVien,g.maHoSo AS maHoSoGiangVien,
 l.ngayPhanCong,l.maNguoiPhanCong,n.hoTen AS tenNguoiPhanCong,
 (SELECT COUNT(*) FROM dbo.DangKyHoc d WHERE d.maLopHocPhan=l.maLopHocPhan AND d.trangThai='DA_DANG_KY') AS siSoHienTai,
 (SELECT COUNT(*) FROM dbo.BuoiHoc b WHERE b.maLopHocPhan=l.maLopHocPhan AND b.trangThai<>'NGHI') AS soBuoiHoc
FROM dbo.LopHocPhan l JOIN dbo.MonHoc m ON m.maMonHoc=l.maMonHoc
JOIN dbo.HocKy h ON h.maHocKy=l.maHocKy
LEFT JOIN dbo.NguoiDung g ON g.maNguoiDung=l.maGiangVien
LEFT JOIN dbo.NguoiDung n ON n.maNguoiDung=l.maNguoiPhanCong;
GO
CREATE OR ALTER VIEW dbo.vw_LuaChonMonHocLHP
AS SELECT m.maMonHoc,m.tenMonHoc,m.trangThai,k.trangThai AS khoaHoatDong
FROM dbo.MonHoc m JOIN dbo.Khoa k ON k.maKhoa=m.maKhoa;
GO
CREATE OR ALTER VIEW dbo.vw_LuaChonHocKyLHP
AS SELECT maHocKy,tenHocKy,namHoc,ngayBatDau,ngayKetThuc FROM dbo.HocKy;
GO
CREATE OR ALTER VIEW dbo.vw_LuaChonGiangVienLHP
AS SELECT maNguoiDung,maHoSo,hoTen FROM dbo.NguoiDung WHERE vaiTro='GIANGVIEN' AND trangThai=1;
GO
CREATE OR ALTER PROCEDURE dbo.usp_LayLuaChonLopHocPhan @maNguoiThucHien INT
AS
BEGIN
 SET NOCOUNT ON;
 IF NOT EXISTS(SELECT 1 FROM dbo.NguoiDung WHERE maNguoiDung=@maNguoiThucHien AND vaiTro='CANBO' AND trangThai=1)
  THROW 50023,N'Chỉ cán bộ được quản lý lớp học phần.',1;
 SELECT maMonHoc,tenMonHoc,trangThai,khoaHoatDong FROM dbo.vw_LuaChonMonHocLHP ORDER BY tenMonHoc,maMonHoc;
 SELECT maHocKy,tenHocKy,namHoc FROM dbo.vw_LuaChonHocKyLHP ORDER BY ngayBatDau DESC,maHocKy;
 SELECT maNguoiDung,maHoSo,hoTen FROM dbo.vw_LuaChonGiangVienLHP ORDER BY hoTen,maNguoiDung;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_LayDanhSachLopHocPhan
 @maNguoiThucHien INT,@tuKhoa NVARCHAR(100)=N'',@maHocKy NVARCHAR(4000)=NULL,
 @trangThai VARCHAR(20)=NULL,@trang INT=1,@kichThuocTrang INT=10
AS
BEGIN
 SET NOCOUNT ON;
 DECLARE @vaiTro VARCHAR(20);
 SELECT @vaiTro=vaiTro FROM dbo.NguoiDung WHERE maNguoiDung=@maNguoiThucHien AND trangThai=1;
 IF @vaiTro IS NULL OR @vaiTro NOT IN ('CANBO','GIANGVIEN') THROW 50023,N'Không được xem danh sách lớp.',1;
 IF @trang IS NULL OR @trang<1 OR @trang>1000000 OR @kichThuocTrang IS NULL OR @kichThuocTrang NOT BETWEEN 1 AND 50
  THROW 50025,N'Phân trang không hợp lệ.',1;
 IF @trangThai IS NOT NULL AND @trangThai NOT IN ('MOI_TAO','MO_DANG_KY','DANG_HOC','KET_THUC','HUY')
  THROW 50025,N'Trạng thái lớp không hợp lệ.',1;
 IF @maHocKy IS NOT NULL AND (LEN(@maHocKy) NOT BETWEEN 1 AND 10 OR @maHocKy COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%')
  THROW 50025,N'Mã học kỳ không hợp lệ.',1;
 SELECT * INTO #Lop FROM dbo.vw_LopHocPhanChiTiet
 WHERE (@vaiTro='CANBO' OR maGiangVien=@maNguoiThucHien)
 AND (@maHocKy IS NULL OR maHocKy=@maHocKy) AND (@trangThai IS NULL OR trangThai=@trangThai)
 AND (ISNULL(@tuKhoa,N'')=N'' OR CHARINDEX(@tuKhoa,maLopHocPhan)>0 OR CHARINDEX(@tuKhoa,tenMonHoc)>0 OR CHARINDEX(@tuKhoa,ISNULL(tenGiangVien,N''))>0);
 SELECT COUNT(*) AS tongSo FROM #Lop;
 SELECT * FROM #Lop ORDER BY maHocKy DESC,maLopHocPhan
 OFFSET (@trang-1)*@kichThuocTrang ROWS FETCH NEXT @kichThuocTrang ROWS ONLY;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_TaoLopHocPhan
 @maNguoiThucHien INT,@maLopHocPhan NVARCHAR(4000),@maMonHoc NVARCHAR(4000),@maHocKy NVARCHAR(4000),@siSoToiDa INT,@maGiangVien INT=NULL
AS
BEGIN
 SET NOCOUNT ON;
 SET XACT_ABORT ON;
 BEGIN TRY
  BEGIN TRANSACTION;
  DECLARE @ketQuaKhoa INT;
  EXEC @ketQuaKhoa=sys.sp_getapplock @Resource=N'QLGD_LopHocPhan_Lich',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
  IF @ketQuaKhoa<0 THROW 50029,N'Lớp đang được xử lý. Hãy thử lại.',1;
 IF NOT EXISTS(SELECT 1 FROM dbo.NguoiDung WITH (HOLDLOCK) WHERE maNguoiDung=@maNguoiThucHien AND vaiTro='CANBO' AND trangThai=1)
  THROW 50023,N'Chỉ cán bộ đang hoạt động được quản lý lớp.',1;
 SET @maLopHocPhan=UPPER(LTRIM(RTRIM(@maLopHocPhan)));
 IF @maLopHocPhan IS NULL OR LEN(@maLopHocPhan) NOT BETWEEN 1 AND 20 OR @maLopHocPhan COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%'
  THROW 50025,N'Mã lớp không hợp lệ.',1;
 SET @maMonHoc=UPPER(LTRIM(RTRIM(@maMonHoc))); SET @maHocKy=UPPER(LTRIM(RTRIM(@maHocKy)));
 IF @maMonHoc IS NULL OR LEN(@maMonHoc) NOT BETWEEN 1 AND 10 OR @maMonHoc COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%'
  OR @maHocKy IS NULL OR LEN(@maHocKy) NOT BETWEEN 1 AND 10 OR @maHocKy COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%'
  OR @siSoToiDa IS NULL OR @siSoToiDa NOT BETWEEN 1 AND 32767 THROW 50025,N'Môn, học kỳ hoặc sĩ số không hợp lệ.',1;
 IF NOT EXISTS(SELECT 1 FROM dbo.HocKy WITH (HOLDLOCK) WHERE maHocKy=@maHocKy) THROW 50025,N'Học kỳ không tồn tại.',1;
 IF NOT EXISTS(SELECT 1 FROM dbo.MonHoc m WITH (HOLDLOCK) JOIN dbo.Khoa k WITH (HOLDLOCK) ON k.maKhoa=m.maKhoa
  WHERE m.maMonHoc=@maMonHoc AND m.trangThai=1 AND k.trangThai=1) THROW 50025,N'Môn học hoặc khoa đã ngừng hoạt động.',1;
 IF @maGiangVien IS NOT NULL AND NOT EXISTS(SELECT 1 FROM dbo.NguoiDung WITH (UPDLOCK,HOLDLOCK)
  WHERE maNguoiDung=@maGiangVien AND vaiTro='GIANGVIEN' AND trangThai=1) THROW 50025,N'Giảng viên không tồn tại hoặc đã bị khóa.',1;

 IF EXISTS(SELECT 1 FROM dbo.LopHocPhan WITH (UPDLOCK,HOLDLOCK) WHERE maLopHocPhan=@maLopHocPhan) THROW 50027,N'Mã lớp học phần đã tồn tại.',1;
 INSERT dbo.LopHocPhan(maLopHocPhan,maMonHoc,maHocKy,siSoToiDa,trangThai,daKhoaDiem,maGiangVien,ngayPhanCong,maNguoiPhanCong)
 VALUES(@maLopHocPhan,@maMonHoc,@maHocKy,@siSoToiDa,'MOI_TAO',0,@maGiangVien,
  CASE WHEN @maGiangVien IS NOT NULL THEN SYSDATETIME() END,CASE WHEN @maGiangVien IS NOT NULL THEN @maNguoiThucHien END);
  COMMIT TRANSACTION;
 END TRY
 BEGIN CATCH
  IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
  THROW;
 END CATCH;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_SuaLopHocPhan
 @maNguoiThucHien INT,@maLopHocPhan NVARCHAR(4000),@maMonHoc NVARCHAR(4000),@maHocKy NVARCHAR(4000),@siSoToiDa INT
AS
BEGIN
 SET NOCOUNT ON;
 SET XACT_ABORT ON;
 BEGIN TRY
  BEGIN TRANSACTION;
  DECLARE @ketQuaKhoa INT;
  EXEC @ketQuaKhoa=sys.sp_getapplock @Resource=N'QLGD_LopHocPhan_Lich',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
  IF @ketQuaKhoa<0 THROW 50029,N'Lớp đang được xử lý. Hãy thử lại.',1;
 IF NOT EXISTS(SELECT 1 FROM dbo.NguoiDung WITH (HOLDLOCK) WHERE maNguoiDung=@maNguoiThucHien AND vaiTro='CANBO' AND trangThai=1)
  THROW 50023,N'Chỉ cán bộ đang hoạt động được quản lý lớp.',1;
 SET @maLopHocPhan=UPPER(LTRIM(RTRIM(@maLopHocPhan)));
 IF @maLopHocPhan IS NULL OR LEN(@maLopHocPhan) NOT BETWEEN 1 AND 20 OR @maLopHocPhan COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%'
  THROW 50025,N'Mã lớp không hợp lệ.',1;
 SET @maMonHoc=UPPER(LTRIM(RTRIM(@maMonHoc))); SET @maHocKy=UPPER(LTRIM(RTRIM(@maHocKy)));
 IF @maMonHoc IS NULL OR LEN(@maMonHoc) NOT BETWEEN 1 AND 10 OR @maMonHoc COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%'
  OR @maHocKy IS NULL OR LEN(@maHocKy) NOT BETWEEN 1 AND 10 OR @maHocKy COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%'
  OR @siSoToiDa IS NULL OR @siSoToiDa NOT BETWEEN 1 AND 32767 THROW 50025,N'Môn, học kỳ hoặc sĩ số không hợp lệ.',1;
 IF NOT EXISTS(SELECT 1 FROM dbo.HocKy WITH (HOLDLOCK) WHERE maHocKy=@maHocKy) THROW 50025,N'Học kỳ không tồn tại.',1;
 DECLARE @trangThaiCu VARCHAR(20),@daKhoaDiem BIT;
 SELECT @trangThaiCu=trangThai,@daKhoaDiem=daKhoaDiem FROM dbo.LopHocPhan WITH (UPDLOCK,HOLDLOCK) WHERE maLopHocPhan=@maLopHocPhan;
 IF @trangThaiCu IS NULL THROW 50024,N'Không tìm thấy lớp học phần.',1;
 IF @trangThaiCu IN ('KET_THUC','HUY') OR @daKhoaDiem=1 THROW 50026,N'Lớp đã kết thúc, hủy hoặc khóa điểm; không được sửa.',1;

 DECLARE @monCu VARCHAR(10),@kyCu VARCHAR(10);
 SELECT @monCu=maMonHoc,@kyCu=maHocKy FROM dbo.LopHocPhan WHERE maLopHocPhan=@maLopHocPhan;
 IF @monCu<>@maMonHoc OR @kyCu<>@maHocKy
 BEGIN
  IF @trangThaiCu<>'MOI_TAO' OR EXISTS(SELECT 1 FROM dbo.BuoiHoc WITH (UPDLOCK,HOLDLOCK) WHERE maLopHocPhan=@maLopHocPhan)
   OR EXISTS(SELECT 1 FROM dbo.DangKyHoc WITH (UPDLOCK,HOLDLOCK) WHERE maLopHocPhan=@maLopHocPhan)
   THROW 50026,N'Chỉ đổi môn/học kỳ của lớp mới tạo chưa có buổi học và đăng ký.',1;
 IF NOT EXISTS(SELECT 1 FROM dbo.MonHoc m WITH (HOLDLOCK) JOIN dbo.Khoa k WITH (HOLDLOCK) ON k.maKhoa=m.maKhoa
  WHERE m.maMonHoc=@maMonHoc AND m.trangThai=1 AND k.trangThai=1) THROW 50025,N'Môn học hoặc khoa đã ngừng hoạt động.',1;
 END;
 IF (SELECT COUNT(*) FROM dbo.DangKyHoc WITH (UPDLOCK,HOLDLOCK) WHERE maLopHocPhan=@maLopHocPhan AND trangThai='DA_DANG_KY')>@siSoToiDa
  THROW 50026,N'Sĩ số tối đa không được thấp hơn số sinh viên đang đăng ký.',1;
 IF EXISTS(SELECT 1 FROM dbo.BuoiHoc b WITH (UPDLOCK,HOLDLOCK) JOIN dbo.PhongHoc p WITH (HOLDLOCK) ON p.maPhong=b.maPhong
  WHERE b.maLopHocPhan=@maLopHocPhan AND b.trangThai<>'NGHI' AND p.sucChua<@siSoToiDa)
  THROW 50022,N'Sĩ số tối đa vượt sức chứa phòng của buổi học.',1;
 UPDATE dbo.LopHocPhan SET maMonHoc=@maMonHoc,maHocKy=@maHocKy,siSoToiDa=@siSoToiDa WHERE maLopHocPhan=@maLopHocPhan;
  COMMIT TRANSACTION;
 END TRY
 BEGIN CATCH
  IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
  THROW;
 END CATCH;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_PhanCongGiangVien
 @maNguoiThucHien INT,@maLopHocPhan NVARCHAR(4000),@maGiangVien INT=NULL
AS
BEGIN
 SET NOCOUNT ON;
 SET XACT_ABORT ON;
 BEGIN TRY
  BEGIN TRANSACTION;
  DECLARE @ketQuaKhoa INT;
  EXEC @ketQuaKhoa=sys.sp_getapplock @Resource=N'QLGD_LopHocPhan_Lich',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
  IF @ketQuaKhoa<0 THROW 50029,N'Lớp đang được xử lý. Hãy thử lại.',1;
 IF NOT EXISTS(SELECT 1 FROM dbo.NguoiDung WITH (HOLDLOCK) WHERE maNguoiDung=@maNguoiThucHien AND vaiTro='CANBO' AND trangThai=1)
  THROW 50023,N'Chỉ cán bộ đang hoạt động được quản lý lớp.',1;
 SET @maLopHocPhan=UPPER(LTRIM(RTRIM(@maLopHocPhan)));
 IF @maLopHocPhan IS NULL OR LEN(@maLopHocPhan) NOT BETWEEN 1 AND 20 OR @maLopHocPhan COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%'
  THROW 50025,N'Mã lớp không hợp lệ.',1;
 DECLARE @trangThaiCu VARCHAR(20),@daKhoaDiem BIT;
 SELECT @trangThaiCu=trangThai,@daKhoaDiem=daKhoaDiem FROM dbo.LopHocPhan WITH (UPDLOCK,HOLDLOCK) WHERE maLopHocPhan=@maLopHocPhan;
 IF @trangThaiCu IS NULL THROW 50024,N'Không tìm thấy lớp học phần.',1;
 IF @trangThaiCu IN ('KET_THUC','HUY') OR @daKhoaDiem=1 THROW 50026,N'Lớp đã kết thúc, hủy hoặc khóa điểm; không được sửa.',1;
 IF @maGiangVien IS NOT NULL AND NOT EXISTS(SELECT 1 FROM dbo.NguoiDung WITH (UPDLOCK,HOLDLOCK)
  WHERE maNguoiDung=@maGiangVien AND vaiTro='GIANGVIEN' AND trangThai=1) THROW 50025,N'Giảng viên không tồn tại hoặc đã bị khóa.',1;

 IF @maGiangVien IS NULL AND @trangThaiCu<>'MOI_TAO' THROW 50026,N'Chỉ gỡ phân công khi lớp ở trạng thái mới tạo.',1;
 IF @maGiangVien IS NOT NULL AND EXISTS(
  SELECT 1 FROM dbo.BuoiHoc a WITH (UPDLOCK,HOLDLOCK)
  JOIN dbo.BuoiHoc b WITH (UPDLOCK,HOLDLOCK) ON a.ngayHoc=b.ngayHoc AND a.tietBatDau<b.tietBatDau+b.soTiet AND b.tietBatDau<a.tietBatDau+a.soTiet
  JOIN dbo.LopHocPhan l WITH (UPDLOCK,HOLDLOCK) ON l.maLopHocPhan=b.maLopHocPhan
  WHERE a.maLopHocPhan=@maLopHocPhan AND b.maLopHocPhan<>@maLopHocPhan AND l.maGiangVien=@maGiangVien AND l.trangThai<>'HUY'
   AND a.trangThai<>'NGHI' AND b.trangThai<>'NGHI') THROW 50021,N'Giảng viên bị trùng lịch với lớp khác.',1;
 UPDATE dbo.LopHocPhan SET maGiangVien=@maGiangVien,
  ngayPhanCong=CASE WHEN @maGiangVien IS NULL THEN NULL WHEN maGiangVien=@maGiangVien THEN ngayPhanCong ELSE SYSDATETIME() END,
  maNguoiPhanCong=CASE WHEN @maGiangVien IS NULL THEN NULL WHEN maGiangVien=@maGiangVien THEN maNguoiPhanCong ELSE @maNguoiThucHien END
 WHERE maLopHocPhan=@maLopHocPhan;
  COMMIT TRANSACTION;
 END TRY
 BEGIN CATCH
  IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
  THROW;
 END CATCH;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_DoiTrangThaiLopHocPhan
 @maNguoiThucHien INT,@maLopHocPhan NVARCHAR(4000),@trangThai NVARCHAR(4000)
AS
BEGIN
 SET NOCOUNT ON;
 SET XACT_ABORT ON;
 BEGIN TRY
  BEGIN TRANSACTION;
  DECLARE @ketQuaKhoa INT;
  EXEC @ketQuaKhoa=sys.sp_getapplock @Resource=N'QLGD_LopHocPhan_Lich',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
  IF @ketQuaKhoa<0 THROW 50029,N'Lớp đang được xử lý. Hãy thử lại.',1;
 IF NOT EXISTS(SELECT 1 FROM dbo.NguoiDung WITH (HOLDLOCK) WHERE maNguoiDung=@maNguoiThucHien AND vaiTro='CANBO' AND trangThai=1)
  THROW 50023,N'Chỉ cán bộ đang hoạt động được quản lý lớp.',1;
 SET @maLopHocPhan=UPPER(LTRIM(RTRIM(@maLopHocPhan)));
 IF @maLopHocPhan IS NULL OR LEN(@maLopHocPhan) NOT BETWEEN 1 AND 20 OR @maLopHocPhan COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Z0-9_-]%'
  THROW 50025,N'Mã lớp không hợp lệ.',1;
 DECLARE @trangThaiCu VARCHAR(20),@daKhoaDiem BIT;
 SELECT @trangThaiCu=trangThai,@daKhoaDiem=daKhoaDiem FROM dbo.LopHocPhan WITH (UPDLOCK,HOLDLOCK) WHERE maLopHocPhan=@maLopHocPhan;
 IF @trangThaiCu IS NULL THROW 50024,N'Không tìm thấy lớp học phần.',1;

 IF @trangThai IS NULL OR @trangThai NOT IN ('MOI_TAO','MO_DANG_KY','DANG_HOC','KET_THUC','HUY') THROW 50025,N'Trạng thái không hợp lệ.',1;
 IF @trangThai<>@trangThaiCu
 BEGIN
  IF NOT ((@trangThaiCu='MOI_TAO' AND @trangThai IN ('MO_DANG_KY','HUY'))
    OR (@trangThaiCu='MO_DANG_KY' AND @trangThai IN ('MOI_TAO','DANG_HOC','HUY'))
    OR (@trangThaiCu='DANG_HOC' AND @trangThai IN ('KET_THUC','HUY')))
   THROW 50026,N'Không thể chuyển trạng thái theo thứ tự này.',1;
  IF @daKhoaDiem=1 AND @trangThai<>'KET_THUC' THROW 50026,N'Lớp đã khóa điểm chỉ được chuyển sang kết thúc.',1;
  IF @trangThai IN ('MOI_TAO','HUY') AND EXISTS(SELECT 1 FROM dbo.DangKyHoc WITH (UPDLOCK,HOLDLOCK) WHERE maLopHocPhan=@maLopHocPhan AND trangThai='DA_DANG_KY')
   THROW 50026,N'Lớp còn sinh viên đang đăng ký; cần xử lý đăng ký trước.',1;
  IF @trangThai IN ('MO_DANG_KY','DANG_HOC')
  BEGIN
   IF NOT EXISTS(SELECT 1 FROM dbo.LopHocPhan l JOIN dbo.NguoiDung g WITH (HOLDLOCK) ON g.maNguoiDung=l.maGiangVien
    WHERE l.maLopHocPhan=@maLopHocPhan AND g.vaiTro='GIANGVIEN' AND g.trangThai=1)
    THROW 50026,N'Cần phân công giảng viên đang hoạt động trước.',1;
   IF NOT EXISTS(SELECT 1 FROM dbo.BuoiHoc WITH (UPDLOCK,HOLDLOCK) WHERE maLopHocPhan=@maLopHocPhan AND trangThai<>'NGHI')
    THROW 50026,N'Cần xếp ít nhất một buổi học trước khi mở lớp.',1;
   IF NOT EXISTS(SELECT 1 FROM dbo.LopHocPhan l JOIN dbo.MonHoc m WITH (HOLDLOCK) ON m.maMonHoc=l.maMonHoc
    JOIN dbo.Khoa k WITH (HOLDLOCK) ON k.maKhoa=m.maKhoa WHERE l.maLopHocPhan=@maLopHocPhan AND m.trangThai=1 AND k.trangThai=1)
    THROW 50026,N'Môn học hoặc khoa đã ngừng hoạt động.',1;
  END;
  UPDATE dbo.LopHocPhan SET trangThai=@trangThai WHERE maLopHocPhan=@maLopHocPhan;
 END;
  COMMIT TRANSACTION;
 END TRY
 BEGIN CATCH
  IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
  THROW;
 END CATCH;
END;
GO
-- Chan sai vai tro ke ca khi ghi truc tiep nhieu dong.
CREATE OR ALTER TRIGGER dbo.trg_LopHocPhan_KiemTraVaiTro
ON dbo.LopHocPhan AFTER INSERT,UPDATE
AS
BEGIN
 SET NOCOUNT ON;
 IF EXISTS(SELECT 1 FROM inserted i LEFT JOIN dbo.NguoiDung g ON g.maNguoiDung=i.maGiangVien
  LEFT JOIN dbo.NguoiDung n ON n.maNguoiDung=i.maNguoiPhanCong
  WHERE i.maGiangVien IS NOT NULL AND (ISNULL(g.vaiTro,'')<>'GIANGVIEN' OR ISNULL(n.vaiTro,'')<>'CANBO'))
  THROW 50023,N'Người được phân công phải là giảng viên, người phân công phải là cán bộ.',1;
END;
GO
