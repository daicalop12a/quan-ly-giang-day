-- Chay sau 02..05; khong tao lai bang, khong nap demo.
USE [QuanLyGiangDay_V2];
GO
SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE OR ALTER VIEW dbo.vw_BuoiHocChiTiet AS
SELECT b.maBuoiHoc,b.maLopHocPhan,b.maPhong,CONVERT(VARCHAR(10),b.ngayHoc,23) AS ngayHoc,b.tietBatDau,b.soTiet,b.trangThai,b.daDiemDanh,b.ghiChu,l.maHocKy,l.maGiangVien,l.trangThai AS trangThaiLop,m.tenMonHoc,g.hoTen AS tenGiangVien,p.tenPhong
FROM dbo.BuoiHoc b JOIN dbo.LopHocPhan l ON l.maLopHocPhan=b.maLopHocPhan
JOIN dbo.MonHoc m ON m.maMonHoc=l.maMonHoc LEFT JOIN dbo.NguoiDung g ON g.maNguoiDung=l.maGiangVien
JOIN dbo.PhongHoc p ON p.maPhong=b.maPhong;
GO
CREATE OR ALTER VIEW dbo.vw_DangKyHocChiTiet AS
SELECT d.*,l.maMonHoc,l.maHocKy,l.maGiangVien,l.daKhoaDiem,l.trangThai AS trangThaiLop,
 m.tenMonHoc,n.hoTen,n.maHoSo,
 CONVERT(VARCHAR(18),CONVERT(VARBINARY(8),d.phienBan),1) AS phienBanHex
FROM dbo.DangKyHoc d JOIN dbo.LopHocPhan l ON l.maLopHocPhan=d.maLopHocPhan
JOIN dbo.MonHoc m ON m.maMonHoc=l.maMonHoc JOIN dbo.NguoiDung n ON n.maNguoiDung=d.maSinhVien;
GO
CREATE OR ALTER VIEW dbo.vw_HoatDongChiTiet AS
SELECT h.maHoatDong,h.tenHoatDong,h.loaiHoatDong,h.moTa,h.diaDiem,CONVERT(VARCHAR(33),h.batDau,126) AS batDau,CONVERT(VARCHAR(33),h.ketThuc,126) AS ketThuc,CONVERT(VARCHAR(33),h.hanDangKy,126) AS hanDangKy,h.soLuongToiDa,h.doiTuong,h.canDuyet,h.trangThai,h.maNguoiTao,(SELECT COUNT(*) FROM dbo.DangKyHoatDong d WHERE d.maHoatDong=h.maHoatDong AND d.trangThai IN ('CHO_DUYET','DA_DUYET')) AS soDaDangKy
FROM dbo.HoatDong h;
GO
CREATE OR ALTER PROCEDURE dbo.usp_XemLichHoc @maNguoiThucHien INT,@duLieu NVARCHAR(MAX)=N'{}'
AS
BEGIN

 SET NOCOUNT ON;
 DECLARE @vaiTro VARCHAR(20);
 SELECT @vaiTro=vaiTro FROM dbo.NguoiDung WHERE maNguoiDung=@maNguoiThucHien AND trangThai=1;
 IF @vaiTro IS NULL OR @vaiTro NOT IN ('CANBO','GIANGVIEN','SINHVIEN') THROW 50103,N'Bạn không có quyền thực hiện thao tác này.',1;
 IF ISNULL(ISJSON(@duLieu),0)<>1 THROW 50100,N'Dữ liệu không hợp lệ.',1;
 IF LEN(ISNULL(JSON_VALUE(@duLieu,'$.maLopHocPhan'),''))>20 OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maPhong'),''))>10
  OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maHocKy'),''))>10 THROW 50100,N'Mã quá dài.',1;
 DECLARE @lop VARCHAR(20)=JSON_VALUE(@duLieu,'$.maLopHocPhan'),@ky VARCHAR(10)=JSON_VALUE(@duLieu,'$.maHocKy'),
 @buoi INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maBuoiHoc')),@hd INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maHoatDong'));

 SELECT b.* FROM dbo.vw_BuoiHocChiTiet b WHERE (@lop IS NULL OR b.maLopHocPhan=@lop) AND (@ky IS NULL OR b.maHocKy=@ky)
 AND (@vaiTro='CANBO' OR @vaiTro='GIANGVIEN' AND b.maGiangVien=@maNguoiThucHien
 OR @vaiTro='SINHVIEN' AND EXISTS(SELECT 1 FROM dbo.DangKyHoc d WHERE d.maLopHocPhan=b.maLopHocPhan AND d.maSinhVien=@maNguoiThucHien AND d.trangThai='DA_DANG_KY'))
 ORDER BY b.ngayHoc,b.tietBatDau,b.maBuoiHoc;
 IF @vaiTro='CANBO' SELECT maPhong,tenPhong,sucChua FROM dbo.PhongHoc WHERE trangThai=1 ORDER BY maPhong;

END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_GhiLichHoc @maNguoiThucHien INT,@thaoTac VARCHAR(30),@duLieu NVARCHAR(MAX)
AS
BEGIN

 SET NOCOUNT ON;
 DECLARE @vaiTro VARCHAR(20);
 SELECT @vaiTro=vaiTro FROM dbo.NguoiDung WHERE maNguoiDung=@maNguoiThucHien AND trangThai=1;
 IF @vaiTro IS NULL OR @vaiTro NOT IN ('CANBO') THROW 50103,N'Bạn không có quyền thực hiện thao tác này.',1;
 IF ISNULL(ISJSON(@duLieu),0)<>1 THROW 50100,N'Dữ liệu không hợp lệ.',1;
 IF LEN(ISNULL(JSON_VALUE(@duLieu,'$.maLopHocPhan'),''))>20 OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maPhong'),''))>10
  OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maHocKy'),''))>10 THROW 50100,N'Mã quá dài.',1;
 DECLARE @lop VARCHAR(20)=JSON_VALUE(@duLieu,'$.maLopHocPhan'),@ky VARCHAR(10)=JSON_VALUE(@duLieu,'$.maHocKy'),
 @buoi INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maBuoiHoc')),@hd INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maHoatDong'));

 SET XACT_ABORT ON;
 BEGIN TRY
 BEGIN TRANSACTION;
 DECLARE @lock INT;
 EXEC @lock=sys.sp_getapplock @Resource=N'QLGD_LopHocPhan_Lich',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
 IF @lock<0 THROW 50109,N'Dữ liệu đang được xử lý. Hãy thử lại.',1;
 EXEC sys.sp_set_session_context @key=N'maNguoiDung',@value=@maNguoiThucHien;
 EXEC sys.sp_set_session_context @key=N'vaiTro',@value=@vaiTro;

 DECLARE @phong VARCHAR(10)=JSON_VALUE(@duLieu,'$.maPhong'),@tiet INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.tietBatDau')),
 @soTiet INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.soTiet')),@tu DATE=TRY_CONVERT(DATE,JSON_VALUE(@duLieu,'$.tuNgay'),126),
 @den DATE=TRY_CONVERT(DATE,JSON_VALUE(@duLieu,'$.denNgay'),126),@thu INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.thu')),
 @ngay DATE=TRY_CONVERT(DATE,JSON_VALUE(@duLieu,'$.ngayHoc'),126),@tt VARCHAR(20)=JSON_VALUE(@duLieu,'$.trangThai'),@gv INT,@siSo INT,@hkTu DATE,@hkDen DATE;
 IF @thaoTac='dieu-chinh'
 BEGIN
  SELECT @lop=maLopHocPhan FROM dbo.BuoiHoc WITH(UPDLOCK,HOLDLOCK) WHERE maBuoiHoc=@buoi;
  IF @lop IS NULL THROW 50104,N'Không tìm thấy buổi học.',1;
  IF EXISTS(SELECT 1 FROM dbo.BuoiHoc WHERE maBuoiHoc=@buoi AND (daDiemDanh=1 OR ngayHoc<CAST(SYSDATETIME() AS DATE))) THROW 50109,N'Không sửa buổi đã điểm danh hoặc đã qua ngày học.',1;
 END;
 SELECT @gv=l.maGiangVien,@siSo=l.siSoToiDa,@hkTu=h.ngayBatDau,@hkDen=h.ngayKetThuc FROM dbo.LopHocPhan l WITH(UPDLOCK,HOLDLOCK) JOIN dbo.HocKy h ON h.maHocKy=l.maHocKy
 WHERE l.maLopHocPhan=@lop AND l.trangThai NOT IN ('HUY','KET_THUC') AND l.daKhoaDiem=0;
 IF @siSo IS NULL THROW 50109,N'Lớp không tồn tại hoặc không còn được sửa lịch.',1;
 IF @gv IS NULL THROW 50109,N'Cần phân công giảng viên trước khi xếp lịch.',1;
 IF @phong IS NULL OR NOT EXISTS(SELECT 1 FROM dbo.PhongHoc WITH(HOLDLOCK) WHERE maPhong=@phong AND trangThai=1 AND sucChua>=@siSo) THROW 50109,N'Phòng không hoạt động hoặc không đủ sức chứa.',1;
 IF @tiet IS NULL OR @tiet NOT BETWEEN 1 AND 255 OR @soTiet IS NULL OR @soTiet NOT BETWEEN 1 AND 255 OR @tiet+@soTiet-1>255 THROW 50100,N'Tiết học không hợp lệ.',1;
 DECLARE @lich TABLE(ngay DATE PRIMARY KEY,tiet INT,soTiet INT);
 IF @thaoTac='xep-lich'
 BEGIN
  IF @tu IS NULL OR @den IS NULL OR @tu>@den OR @tu<@hkTu OR @den>@hkDen OR DATEDIFF(DAY,@tu,@den)>366 OR @thu IS NULL OR @thu NOT BETWEEN 2 AND 8 THROW 50100,N'Chọn khoảng ngày trong học kỳ, tối đa 367 ngày; thứ 2–7, chủ nhật là 8.',1;
  ;WITH ngay AS(SELECT @tu AS d UNION ALL SELECT DATEADD(DAY,1,d) FROM ngay WHERE d<@den)
  INSERT @lich SELECT d,@tiet,@soTiet FROM ngay WHERE ((DATEDIFF(DAY,CONVERT(DATE,'19000101'),d)%7+7)%7)+2=@thu OPTION(MAXRECURSION 367);
 END
 ELSE IF @thaoTac='dieu-chinh'
 BEGIN
  IF @ngay IS NULL OR @ngay<@hkTu OR @ngay>@hkDen OR @tt IS NULL OR @tt NOT IN ('BINH_THUONG','NGHI','DAY_BU') THROW 50100,N'Ngày hoặc trạng thái buổi học không hợp lệ.',1;
  IF @tt<>'NGHI' INSERT @lich VALUES(@ngay,@tiet,@soTiet);
 END
 ELSE THROW 50100,N'Thao tác không hợp lệ.',1;
 IF @thaoTac='xep-lich' AND NOT EXISTS(SELECT 1 FROM @lich) THROW 50100,N'Không có ngày nào khớp thứ đã chọn.',1;
 IF EXISTS(SELECT 1 FROM @lich a JOIN dbo.vw_BuoiHocChiTiet b WITH(UPDLOCK,HOLDLOCK) ON a.ngay=b.ngayHoc AND a.tiet<b.tietBatDau+b.soTiet AND b.tietBatDau<a.tiet+a.soTiet
 WHERE b.trangThai<>'NGHI' AND b.trangThaiLop<>'HUY' AND (@buoi IS NULL OR b.maBuoiHoc<>@buoi) AND (b.maPhong=@phong OR b.maGiangVien=@gv OR b.maLopHocPhan=@lop)) THROW 50109,N'Trùng lịch phòng, giảng viên hoặc lớp.',1;
 IF EXISTS(SELECT 1 FROM @lich a JOIN dbo.vw_BuoiHocChiTiet b ON a.ngay=b.ngayHoc AND a.tiet<b.tietBatDau+b.soTiet AND b.tietBatDau<a.tiet+a.soTiet
 JOIN dbo.DangKyHoc d1 ON d1.maLopHocPhan=@lop AND d1.trangThai='DA_DANG_KY' JOIN dbo.DangKyHoc d2 ON d2.maSinhVien=d1.maSinhVien AND d2.maLopHocPhan=b.maLopHocPhan AND d2.trangThai='DA_DANG_KY'
 WHERE b.maLopHocPhan<>@lop AND b.trangThai<>'NGHI' AND b.trangThaiLop<>'HUY' AND (@buoi IS NULL OR b.maBuoiHoc<>@buoi)) THROW 50109,N'Lịch mới bị trùng lịch sinh viên đã đăng ký.',1;
 IF @thaoTac='xep-lich' INSERT dbo.BuoiHoc(maLopHocPhan,maPhong,ngayHoc,tietBatDau,soTiet,trangThai) SELECT @lop,@phong,ngay,tiet,soTiet,CASE WHEN JSON_VALUE(@duLieu,'$.dayBu')='true' THEN 'DAY_BU' ELSE 'BINH_THUONG' END FROM @lich;
 ELSE UPDATE dbo.BuoiHoc SET maPhong=@phong,ngayHoc=@ngay,tietBatDau=@tiet,soTiet=@soTiet,trangThai=@tt,ghiChu=JSON_VALUE(@duLieu,'$.ghiChu') WHERE maBuoiHoc=@buoi;

 COMMIT TRANSACTION;
 EXEC sys.sp_set_session_context @key=N'maNguoiDung',@value=NULL;
 EXEC sys.sp_set_session_context @key=N'vaiTro',@value=NULL;
 END TRY
 BEGIN CATCH
 IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
 EXEC sys.sp_set_session_context @key=N'maNguoiDung',@value=NULL;
 EXEC sys.sp_set_session_context @key=N'vaiTro',@value=NULL;
 THROW;
 END CATCH;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_XemDangKyHoc @maNguoiThucHien INT,@duLieu NVARCHAR(MAX)=N'{}'
AS
BEGIN

 SET NOCOUNT ON;
 DECLARE @vaiTro VARCHAR(20);
 SELECT @vaiTro=vaiTro FROM dbo.NguoiDung WHERE maNguoiDung=@maNguoiThucHien AND trangThai=1;
 IF @vaiTro IS NULL OR @vaiTro NOT IN ('SINHVIEN') THROW 50103,N'Bạn không có quyền thực hiện thao tác này.',1;
 IF ISNULL(ISJSON(@duLieu),0)<>1 THROW 50100,N'Dữ liệu không hợp lệ.',1;
 IF LEN(ISNULL(JSON_VALUE(@duLieu,'$.maLopHocPhan'),''))>20 OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maPhong'),''))>10
  OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maHocKy'),''))>10 THROW 50100,N'Mã quá dài.',1;
 DECLARE @lop VARCHAR(20)=JSON_VALUE(@duLieu,'$.maLopHocPhan'),@ky VARCHAR(10)=JSON_VALUE(@duLieu,'$.maHocKy'),
 @buoi INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maBuoiHoc')),@hd INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maHoatDong'));

 SELECT v.*,CONVERT(VARCHAR(33),h.dangKyTu,126) AS dangKyTu,CONVERT(VARCHAR(33),h.dangKyDen,126) AS dangKyDen,d.trangThai AS dangKyCuaToi FROM dbo.vw_LopHocPhanChiTiet v JOIN dbo.HocKy h ON h.maHocKy=v.maHocKy
 LEFT JOIN dbo.DangKyHoc d ON d.maLopHocPhan=v.maLopHocPhan AND d.maSinhVien=@maNguoiThucHien
 WHERE (@ky IS NULL OR v.maHocKy=@ky) AND (v.trangThai='MO_DANG_KY' OR d.maDangKy IS NOT NULL) ORDER BY v.maHocKy DESC,v.maLopHocPhan;

END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_GhiDangKyHoc @maNguoiThucHien INT,@thaoTac VARCHAR(30),@duLieu NVARCHAR(MAX)
AS
BEGIN

 SET NOCOUNT ON;
 DECLARE @vaiTro VARCHAR(20);
 SELECT @vaiTro=vaiTro FROM dbo.NguoiDung WHERE maNguoiDung=@maNguoiThucHien AND trangThai=1;
 IF @vaiTro IS NULL OR @vaiTro NOT IN ('SINHVIEN') THROW 50103,N'Bạn không có quyền thực hiện thao tác này.',1;
 IF ISNULL(ISJSON(@duLieu),0)<>1 THROW 50100,N'Dữ liệu không hợp lệ.',1;
 IF LEN(ISNULL(JSON_VALUE(@duLieu,'$.maLopHocPhan'),''))>20 OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maPhong'),''))>10
  OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maHocKy'),''))>10 THROW 50100,N'Mã quá dài.',1;
 DECLARE @lop VARCHAR(20)=JSON_VALUE(@duLieu,'$.maLopHocPhan'),@ky VARCHAR(10)=JSON_VALUE(@duLieu,'$.maHocKy'),
 @buoi INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maBuoiHoc')),@hd INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maHoatDong'));

 SET XACT_ABORT ON;
 BEGIN TRY
 BEGIN TRANSACTION;
 DECLARE @lock INT;
 EXEC @lock=sys.sp_getapplock @Resource=N'QLGD_LopHocPhan_Lich',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
 IF @lock<0 THROW 50109,N'Dữ liệu đang được xử lý. Hãy thử lại.',1;
 EXEC sys.sp_set_session_context @key=N'maNguoiDung',@value=@maNguoiThucHien;
 EXEC sys.sp_set_session_context @key=N'vaiTro',@value=@vaiTro;

 DECLARE @mon VARCHAR(10),@trangThai VARCHAR(20),@max INT,@mo DATETIME2,@dong DATETIME2;
 SELECT @mon=l.maMonHoc,@ky=l.maHocKy,@trangThai=l.trangThai,@max=l.siSoToiDa,@mo=h.dangKyTu,@dong=h.dangKyDen
 FROM dbo.LopHocPhan l WITH(UPDLOCK,HOLDLOCK) JOIN dbo.HocKy h ON h.maHocKy=l.maHocKy WHERE l.maLopHocPhan=@lop;
 IF @max IS NULL THROW 50104,N'Không tìm thấy lớp.',1;
 IF SYSDATETIME()<@mo OR SYSDATETIME()>@dong THROW 50109,N'Ngoài thời gian đăng ký của học kỳ.',1;
 IF @thaoTac='dang-ky'
 BEGIN
  IF @trangThai<>'MO_DANG_KY' THROW 50109,N'Lớp chưa mở đăng ký.',1;
  IF EXISTS(SELECT 1 FROM dbo.DangKyHoc WHERE maLopHocPhan=@lop AND maSinhVien=@maNguoiThucHien AND trangThai='DA_DANG_KY') THROW 50109,N'Bạn đã đăng ký lớp này.',1;
  IF (SELECT COUNT(*) FROM dbo.DangKyHoc WITH(UPDLOCK,HOLDLOCK) WHERE maLopHocPhan=@lop AND trangThai='DA_DANG_KY')>=@max THROW 50109,N'Lớp đã đủ sĩ số.',1;
  IF EXISTS(SELECT 1 FROM dbo.DangKyHoc d JOIN dbo.LopHocPhan l ON l.maLopHocPhan=d.maLopHocPhan WHERE d.maSinhVien=@maNguoiThucHien AND d.trangThai='DA_DANG_KY' AND l.maHocKy=@ky AND l.maMonHoc=@mon) THROW 50109,N'Bạn đã đăng ký môn này trong học kỳ.',1;
  IF EXISTS(SELECT 1 FROM dbo.BuoiHoc a JOIN dbo.vw_BuoiHocChiTiet b ON a.ngayHoc=b.ngayHoc AND a.tietBatDau<b.tietBatDau+b.soTiet AND b.tietBatDau<a.tietBatDau+a.soTiet
  JOIN dbo.DangKyHoc d ON d.maLopHocPhan=b.maLopHocPhan AND d.maSinhVien=@maNguoiThucHien AND d.trangThai='DA_DANG_KY' WHERE a.maLopHocPhan=@lop AND a.trangThai<>'NGHI' AND b.trangThai<>'NGHI' AND b.trangThaiLop<>'HUY') THROW 50109,N'Trùng lịch với lớp đã đăng ký.',1;
  IF EXISTS(SELECT 1 FROM dbo.DangKyHoc WHERE maSinhVien=@maNguoiThucHien AND maLopHocPhan=@lop) UPDATE dbo.DangKyHoc SET trangThai='DA_DANG_KY',ngayDangKy=SYSDATETIME() WHERE maSinhVien=@maNguoiThucHien AND maLopHocPhan=@lop;
  ELSE INSERT dbo.DangKyHoc(maSinhVien,maLopHocPhan) VALUES(@maNguoiThucHien,@lop);
 END
 ELSE IF @thaoTac='huy'
 BEGIN
  IF @trangThai<>'MO_DANG_KY' THROW 50109,N'Lớp không còn cho hủy đăng ký.',1;
  UPDATE dbo.DangKyHoc SET trangThai='DA_HUY' WHERE maSinhVien=@maNguoiThucHien AND maLopHocPhan=@lop AND trangThai='DA_DANG_KY';
  IF @@ROWCOUNT=0 THROW 50109,N'Không có đăng ký còn hiệu lực.',1;
 END ELSE THROW 50100,N'Thao tác không hợp lệ.',1;

 COMMIT TRANSACTION;
 EXEC sys.sp_set_session_context @key=N'maNguoiDung',@value=NULL;
 EXEC sys.sp_set_session_context @key=N'vaiTro',@value=NULL;
 END TRY
 BEGIN CATCH
 IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
 EXEC sys.sp_set_session_context @key=N'maNguoiDung',@value=NULL;
 EXEC sys.sp_set_session_context @key=N'vaiTro',@value=NULL;
 THROW;
 END CATCH;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_XemDiemDanh @maNguoiThucHien INT,@duLieu NVARCHAR(MAX)=N'{}'
AS
BEGIN

 SET NOCOUNT ON;
 DECLARE @vaiTro VARCHAR(20);
 SELECT @vaiTro=vaiTro FROM dbo.NguoiDung WHERE maNguoiDung=@maNguoiThucHien AND trangThai=1;
 IF @vaiTro IS NULL OR @vaiTro NOT IN ('CANBO','GIANGVIEN','SINHVIEN') THROW 50103,N'Bạn không có quyền thực hiện thao tác này.',1;
 IF ISNULL(ISJSON(@duLieu),0)<>1 THROW 50100,N'Dữ liệu không hợp lệ.',1;
 IF LEN(ISNULL(JSON_VALUE(@duLieu,'$.maLopHocPhan'),''))>20 OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maPhong'),''))>10
  OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maHocKy'),''))>10 THROW 50100,N'Mã quá dài.',1;
 DECLARE @lop VARCHAR(20)=JSON_VALUE(@duLieu,'$.maLopHocPhan'),@ky VARCHAR(10)=JSON_VALUE(@duLieu,'$.maHocKy'),
 @buoi INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maBuoiHoc')),@hd INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maHoatDong'));

 SELECT b.maBuoiHoc,b.maLopHocPhan,b.tenMonHoc,b.ngayHoc,b.tietBatDau,b.trangThai,b.daDiemDanh FROM dbo.vw_BuoiHocChiTiet b
 WHERE (@lop IS NULL OR b.maLopHocPhan=@lop) AND (@vaiTro='CANBO' OR @vaiTro='GIANGVIEN' AND b.maGiangVien=@maNguoiThucHien OR @vaiTro='SINHVIEN' AND EXISTS(SELECT 1 FROM dbo.DangKyHoc d WHERE d.maLopHocPhan=b.maLopHocPhan AND d.maSinhVien=@maNguoiThucHien AND d.trangThai='DA_DANG_KY')) ORDER BY b.ngayHoc DESC,b.tietBatDau;
 SELECT b.maBuoiHoc,d.maSinhVien,n.maHoSo,n.hoTen,x.trangThai,x.ghiChu FROM dbo.vw_BuoiHocChiTiet b JOIN dbo.DangKyHoc d ON d.maLopHocPhan=b.maLopHocPhan AND d.trangThai='DA_DANG_KY' JOIN dbo.NguoiDung n ON n.maNguoiDung=d.maSinhVien
 LEFT JOIN dbo.DiemDanh x ON x.maBuoiHoc=b.maBuoiHoc AND x.maSinhVien=d.maSinhVien
 WHERE b.maBuoiHoc=@buoi AND (@vaiTro='CANBO' OR @vaiTro='GIANGVIEN' AND b.maGiangVien=@maNguoiThucHien OR @vaiTro='SINHVIEN' AND d.maSinhVien=@maNguoiThucHien) ORDER BY n.maHoSo;

END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_GhiDiemDanh @maNguoiThucHien INT,@thaoTac VARCHAR(30),@duLieu NVARCHAR(MAX)
AS
BEGIN

 SET NOCOUNT ON;
 DECLARE @vaiTro VARCHAR(20);
 SELECT @vaiTro=vaiTro FROM dbo.NguoiDung WHERE maNguoiDung=@maNguoiThucHien AND trangThai=1;
 IF @vaiTro IS NULL OR @vaiTro NOT IN ('GIANGVIEN') THROW 50103,N'Bạn không có quyền thực hiện thao tác này.',1;
 IF ISNULL(ISJSON(@duLieu),0)<>1 THROW 50100,N'Dữ liệu không hợp lệ.',1;
 IF LEN(ISNULL(JSON_VALUE(@duLieu,'$.maLopHocPhan'),''))>20 OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maPhong'),''))>10
  OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maHocKy'),''))>10 THROW 50100,N'Mã quá dài.',1;
 DECLARE @lop VARCHAR(20)=JSON_VALUE(@duLieu,'$.maLopHocPhan'),@ky VARCHAR(10)=JSON_VALUE(@duLieu,'$.maHocKy'),
 @buoi INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maBuoiHoc')),@hd INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maHoatDong'));

 SET XACT_ABORT ON;
 BEGIN TRY
 BEGIN TRANSACTION;
 DECLARE @lock INT;
 EXEC @lock=sys.sp_getapplock @Resource=N'QLGD_LopHocPhan_Lich',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
 IF @lock<0 THROW 50109,N'Dữ liệu đang được xử lý. Hãy thử lại.',1;
 EXEC sys.sp_set_session_context @key=N'maNguoiDung',@value=@maNguoiThucHien;
 EXEC sys.sp_set_session_context @key=N'vaiTro',@value=@vaiTro;

 IF @thaoTac<>'luu' THROW 50100,N'Thao tác không hợp lệ.',1;
 SET @lop=NULL;
 SELECT @lop=b.maLopHocPhan FROM dbo.BuoiHoc b WITH(UPDLOCK,HOLDLOCK) JOIN dbo.LopHocPhan l ON l.maLopHocPhan=b.maLopHocPhan
 WHERE b.maBuoiHoc=@buoi AND l.maGiangVien=@maNguoiThucHien AND l.trangThai='DANG_HOC' AND b.trangThai<>'NGHI' AND b.ngayHoc<=CAST(SYSDATETIME() AS DATE);
 IF @lop IS NULL THROW 50103,N'Chỉ điểm danh buổi đã đến ngày học, không nghỉ, thuộc lớp đang học mình phụ trách.',1;
 DECLARE @ds TABLE(maSinhVien INT,trangThai VARCHAR(20),ghiChu NVARCHAR(255));
 INSERT @ds SELECT maSinhVien,trangThai,ghiChu FROM OPENJSON(@duLieu,'$.items') WITH(maSinhVien INT,trangThai VARCHAR(20),ghiChu NVARCHAR(255));
 IF NOT EXISTS(SELECT 1 FROM @ds) OR (SELECT COUNT(*) FROM @ds)>500 OR (SELECT COUNT(*) FROM @ds)<>(SELECT COUNT(*) FROM dbo.DangKyHoc WHERE maLopHocPhan=@lop AND trangThai='DA_DANG_KY') OR EXISTS(SELECT maSinhVien FROM @ds GROUP BY maSinhVien HAVING COUNT(*)>1)
 OR EXISTS(SELECT 1 FROM @ds a WHERE a.maSinhVien IS NULL OR a.trangThai IS NULL OR a.trangThai NOT IN ('CO_MAT','VANG','VANG_CO_PHEP','DI_MUON') OR NOT EXISTS(SELECT 1 FROM dbo.DangKyHoc d WHERE d.maLopHocPhan=@lop AND d.maSinhVien=a.maSinhVien AND d.trangThai='DA_DANG_KY')) THROW 50100,N'Danh sách điểm danh không hợp lệ.',1;
 UPDATE d SET trangThai=s.trangThai,ghiChu=s.ghiChu,thoiGianCapNhat=SYSDATETIME() FROM dbo.DiemDanh d JOIN @ds s ON s.maSinhVien=d.maSinhVien WHERE d.maBuoiHoc=@buoi;
 INSERT dbo.DiemDanh(maBuoiHoc,maSinhVien,trangThai,ghiChu) SELECT @buoi,s.maSinhVien,s.trangThai,s.ghiChu FROM @ds s WHERE NOT EXISTS(SELECT 1 FROM dbo.DiemDanh d WHERE d.maBuoiHoc=@buoi AND d.maSinhVien=s.maSinhVien);
 UPDATE dbo.BuoiHoc SET daDiemDanh=1 WHERE maBuoiHoc=@buoi;

 COMMIT TRANSACTION;
 EXEC sys.sp_set_session_context @key=N'maNguoiDung',@value=NULL;
 EXEC sys.sp_set_session_context @key=N'vaiTro',@value=NULL;
 END TRY
 BEGIN CATCH
 IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
 EXEC sys.sp_set_session_context @key=N'maNguoiDung',@value=NULL;
 EXEC sys.sp_set_session_context @key=N'vaiTro',@value=NULL;
 THROW;
 END CATCH;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_XemBangDiem @maNguoiThucHien INT,@duLieu NVARCHAR(MAX)=N'{}'
AS
BEGIN

 SET NOCOUNT ON;
 DECLARE @vaiTro VARCHAR(20);
 SELECT @vaiTro=vaiTro FROM dbo.NguoiDung WHERE maNguoiDung=@maNguoiThucHien AND trangThai=1;
 IF @vaiTro IS NULL OR @vaiTro NOT IN ('CANBO','GIANGVIEN','SINHVIEN') THROW 50103,N'Bạn không có quyền thực hiện thao tác này.',1;
 IF ISNULL(ISJSON(@duLieu),0)<>1 THROW 50100,N'Dữ liệu không hợp lệ.',1;
 IF LEN(ISNULL(JSON_VALUE(@duLieu,'$.maLopHocPhan'),''))>20 OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maPhong'),''))>10
  OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maHocKy'),''))>10 THROW 50100,N'Mã quá dài.',1;
 DECLARE @lop VARCHAR(20)=JSON_VALUE(@duLieu,'$.maLopHocPhan'),@ky VARCHAR(10)=JSON_VALUE(@duLieu,'$.maHocKy'),
 @buoi INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maBuoiHoc')),@hd INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maHoatDong'));

 SELECT maDangKy,maLopHocPhan,maSinhVien,maHoSo,hoTen,tenMonHoc,maHocKy,daKhoaDiem,
 CASE WHEN @vaiTro<>'SINHVIEN' OR daKhoaDiem=1 THEN diemQuaTrinh END AS diemQuaTrinh,
 CASE WHEN @vaiTro<>'SINHVIEN' OR daKhoaDiem=1 THEN diemCuoiKy END AS diemCuoiKy,
 CASE WHEN @vaiTro<>'SINHVIEN' OR daKhoaDiem=1 THEN diemTongKet END AS diemTongKet,phienBanHex
 FROM dbo.vw_DangKyHocChiTiet WHERE trangThai='DA_DANG_KY' AND (@lop IS NULL OR maLopHocPhan=@lop)
 AND (@vaiTro='CANBO' OR @vaiTro='GIANGVIEN' AND maGiangVien=@maNguoiThucHien OR @vaiTro='SINHVIEN' AND maSinhVien=@maNguoiThucHien) ORDER BY maLopHocPhan,maHoSo;
 IF @vaiTro='CANBO' SELECT TOP(200) x.*,n.hoTen AS nguoiSua FROM dbo.LichSuSuaDiem x JOIN dbo.NguoiDung n ON n.maNguoiDung=x.maNguoiSua JOIN dbo.DangKyHoc d ON d.maDangKy=x.maDangKy WHERE @lop IS NULL OR d.maLopHocPhan=@lop ORDER BY x.maLichSu DESC;

END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_GhiBangDiem @maNguoiThucHien INT,@thaoTac VARCHAR(30),@duLieu NVARCHAR(MAX)
AS
BEGIN

 SET NOCOUNT ON;
 DECLARE @vaiTro VARCHAR(20);
 SELECT @vaiTro=vaiTro FROM dbo.NguoiDung WHERE maNguoiDung=@maNguoiThucHien AND trangThai=1;
 IF @vaiTro IS NULL OR @vaiTro NOT IN ('CANBO','GIANGVIEN') THROW 50103,N'Bạn không có quyền thực hiện thao tác này.',1;
 IF ISNULL(ISJSON(@duLieu),0)<>1 THROW 50100,N'Dữ liệu không hợp lệ.',1;
 IF LEN(ISNULL(JSON_VALUE(@duLieu,'$.maLopHocPhan'),''))>20 OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maPhong'),''))>10
  OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maHocKy'),''))>10 THROW 50100,N'Mã quá dài.',1;
 DECLARE @lop VARCHAR(20)=JSON_VALUE(@duLieu,'$.maLopHocPhan'),@ky VARCHAR(10)=JSON_VALUE(@duLieu,'$.maHocKy'),
 @buoi INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maBuoiHoc')),@hd INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maHoatDong'));

 SET XACT_ABORT ON;
 BEGIN TRY
 BEGIN TRANSACTION;
 DECLARE @lock INT;
 EXEC @lock=sys.sp_getapplock @Resource=N'QLGD_LopHocPhan_Lich',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
 IF @lock<0 THROW 50109,N'Dữ liệu đang được xử lý. Hãy thử lại.',1;
 EXEC sys.sp_set_session_context @key=N'maNguoiDung',@value=@maNguoiThucHien;
 EXEC sys.sp_set_session_context @key=N'vaiTro',@value=@vaiTro;

 DECLARE @khoa BIT,@gv INT;
 SELECT @khoa=daKhoaDiem,@gv=maGiangVien FROM dbo.LopHocPhan WITH(UPDLOCK,HOLDLOCK) WHERE maLopHocPhan=@lop AND trangThai IN ('DANG_HOC','KET_THUC');
 IF @khoa IS NULL THROW 50109,N'Lớp không tồn tại hoặc chưa bắt đầu học.',1;
 IF @thaoTac IN ('nhap','khoa') AND (@vaiTro<>'GIANGVIEN' OR @gv<>@maNguoiThucHien OR @gv IS NULL) THROW 50103,N'Không phụ trách lớp.',1;
 IF @thaoTac='sua' AND @vaiTro<>'CANBO' THROW 50103,N'Chỉ cán bộ được sửa điểm đã nhập.',1;
 IF @thaoTac='khoa'
 BEGIN
  IF @khoa=1 THROW 50109,N'Lớp đã khóa điểm.',1;
  IF NOT EXISTS(SELECT 1 FROM dbo.DangKyHoc WHERE maLopHocPhan=@lop AND trangThai='DA_DANG_KY') OR EXISTS(SELECT 1 FROM dbo.DangKyHoc WITH(UPDLOCK,HOLDLOCK) WHERE maLopHocPhan=@lop AND trangThai='DA_DANG_KY' AND (diemQuaTrinh IS NULL OR diemCuoiKy IS NULL)) THROW 50109,N'Cần đủ điểm cho mọi sinh viên trước khi khóa.',1;
  UPDATE dbo.LopHocPhan SET daKhoaDiem=1 WHERE maLopHocPhan=@lop;
 END
 ELSE IF @thaoTac IN ('nhap','sua')
 BEGIN
  IF @thaoTac='nhap' AND @khoa=1 THROW 50109,N'Lớp đã khóa điểm.',1;
  DECLARE @ds TABLE(maDangKy INT,qt DECIMAL(10,4),ck DECIMAL(10,4),phienBan VARCHAR(18));
  INSERT @ds SELECT maDangKy,qt,ck,phienBan FROM OPENJSON(@duLieu,'$.items') WITH(maDangKy INT,qt DECIMAL(10,4) '$.diemQuaTrinh',ck DECIMAL(10,4) '$.diemCuoiKy',phienBan VARCHAR(18) '$.phienBanHex');
  IF NOT EXISTS(SELECT 1 FROM @ds) OR EXISTS(SELECT maDangKy FROM @ds GROUP BY maDangKy HAVING COUNT(*)>1) OR EXISTS(SELECT 1 FROM @ds s WHERE (qt IS NOT NULL AND (qt NOT BETWEEN 0 AND 10 OR qt<>ROUND(qt,1))) OR (ck IS NOT NULL AND (ck NOT BETWEEN 0 AND 10 OR ck<>ROUND(ck,1))) OR NOT EXISTS(SELECT 1 FROM dbo.DangKyHoc d WHERE d.maDangKy=s.maDangKy AND d.maLopHocPhan=@lop AND d.trangThai='DA_DANG_KY')) THROW 50100,N'Danh sách điểm không hợp lệ, điểm từ 0 đến 10 với một số thập phân.',1;
  IF EXISTS(SELECT 1 FROM @ds s JOIN dbo.DangKyHoc d WITH(UPDLOCK,HOLDLOCK) ON d.maDangKy=s.maDangKy WHERE s.phienBan IS NULL OR TRY_CONVERT(BINARY(8),s.phienBan,1) IS NULL OR d.phienBan<>TRY_CONVERT(BINARY(8),s.phienBan,1)) THROW 50109,N'Điểm vừa thay đổi. Tải lại trước khi lưu.',1;
  IF @thaoTac='nhap' AND EXISTS(SELECT 1 FROM @ds s JOIN dbo.DangKyHoc d ON d.maDangKy=s.maDangKy WHERE d.diemQuaTrinh IS NOT NULL AND (s.qt IS NULL OR d.diemQuaTrinh<>s.qt) OR d.diemCuoiKy IS NOT NULL AND (s.ck IS NULL OR d.diemCuoiKy<>s.ck)) THROW 50103,N'Giảng viên chỉ nhập vào ô còn trống; nhờ cán bộ sửa điểm đã có.',1;
  IF @khoa=1 AND EXISTS(SELECT 1 FROM @ds WHERE qt IS NULL OR ck IS NULL) THROW 50109,N'Không xóa trống điểm của lớp đã khóa.',1;
  UPDATE d SET diemQuaTrinh=s.qt,diemCuoiKy=s.ck FROM dbo.DangKyHoc d JOIN @ds s ON s.maDangKy=d.maDangKy;
 END ELSE THROW 50100,N'Thao tác không hợp lệ.',1;

 COMMIT TRANSACTION;
 EXEC sys.sp_set_session_context @key=N'maNguoiDung',@value=NULL;
 EXEC sys.sp_set_session_context @key=N'vaiTro',@value=NULL;
 END TRY
 BEGIN CATCH
 IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
 EXEC sys.sp_set_session_context @key=N'maNguoiDung',@value=NULL;
 EXEC sys.sp_set_session_context @key=N'vaiTro',@value=NULL;
 THROW;
 END CATCH;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_XemDanhGia @maNguoiThucHien INT,@duLieu NVARCHAR(MAX)=N'{}'
AS
BEGIN

 SET NOCOUNT ON;
 DECLARE @vaiTro VARCHAR(20);
 SELECT @vaiTro=vaiTro FROM dbo.NguoiDung WHERE maNguoiDung=@maNguoiThucHien AND trangThai=1;
 IF @vaiTro IS NULL OR @vaiTro NOT IN ('CANBO','GIANGVIEN','SINHVIEN') THROW 50103,N'Bạn không có quyền thực hiện thao tác này.',1;
 IF ISNULL(ISJSON(@duLieu),0)<>1 THROW 50100,N'Dữ liệu không hợp lệ.',1;
 IF LEN(ISNULL(JSON_VALUE(@duLieu,'$.maLopHocPhan'),''))>20 OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maPhong'),''))>10
  OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maHocKy'),''))>10 THROW 50100,N'Mã quá dài.',1;
 DECLARE @lop VARCHAR(20)=JSON_VALUE(@duLieu,'$.maLopHocPhan'),@ky VARCHAR(10)=JSON_VALUE(@duLieu,'$.maHocKy'),
 @buoi INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maBuoiHoc')),@hd INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maHoatDong'));

 IF @vaiTro='SINHVIEN' SELECT d.maLopHocPhan,d.tenMonHoc,CONVERT(VARCHAR(33),d.ngayDanhGia,126) AS ngayDanhGia,CONVERT(VARCHAR(33),h.danhGiaTu,126) AS danhGiaTu,CONVERT(VARCHAR(33),h.danhGiaDen,126) AS danhGiaDen FROM dbo.vw_DangKyHocChiTiet d JOIN dbo.HocKy h ON h.maHocKy=d.maHocKy WHERE d.maSinhVien=@maNguoiThucHien AND d.trangThai='DA_DANG_KY' ORDER BY d.maLopHocPhan;
 ELSE SELECT d.maLopHocPhan,d.tenMonHoc,COUNT(*) AS soLuot,AVG(CAST(d.diemNoiDung AS DECIMAL(4,2))) AS noiDung,AVG(CAST(d.diemPhuongPhap AS DECIMAL(4,2))) AS phuongPhap,AVG(CAST(d.diemTuongTac AS DECIMAL(4,2))) AS tuongTac,AVG(CAST(d.diemCongBang AS DECIMAL(4,2))) AS congBang
 FROM dbo.vw_DangKyHocChiTiet d WHERE d.ngayDanhGia IS NOT NULL AND (@vaiTro='CANBO' OR d.maGiangVien=@maNguoiThucHien) AND (@lop IS NULL OR d.maLopHocPhan=@lop) GROUP BY d.maLopHocPhan,d.tenMonHoc;

END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_GhiDanhGia @maNguoiThucHien INT,@thaoTac VARCHAR(30),@duLieu NVARCHAR(MAX)
AS
BEGIN

 SET NOCOUNT ON;
 DECLARE @vaiTro VARCHAR(20);
 SELECT @vaiTro=vaiTro FROM dbo.NguoiDung WHERE maNguoiDung=@maNguoiThucHien AND trangThai=1;
 IF @vaiTro IS NULL OR @vaiTro NOT IN ('SINHVIEN') THROW 50103,N'Bạn không có quyền thực hiện thao tác này.',1;
 IF ISNULL(ISJSON(@duLieu),0)<>1 THROW 50100,N'Dữ liệu không hợp lệ.',1;
 IF LEN(ISNULL(JSON_VALUE(@duLieu,'$.maLopHocPhan'),''))>20 OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maPhong'),''))>10
  OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maHocKy'),''))>10 THROW 50100,N'Mã quá dài.',1;
 DECLARE @lop VARCHAR(20)=JSON_VALUE(@duLieu,'$.maLopHocPhan'),@ky VARCHAR(10)=JSON_VALUE(@duLieu,'$.maHocKy'),
 @buoi INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maBuoiHoc')),@hd INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maHoatDong'));

 SET XACT_ABORT ON;
 BEGIN TRY
 BEGIN TRANSACTION;
 DECLARE @lock INT;
 EXEC @lock=sys.sp_getapplock @Resource=N'QLGD_LopHocPhan_Lich',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
 IF @lock<0 THROW 50109,N'Dữ liệu đang được xử lý. Hãy thử lại.',1;
 EXEC sys.sp_set_session_context @key=N'maNguoiDung',@value=@maNguoiThucHien;
 EXEC sys.sp_set_session_context @key=N'vaiTro',@value=@vaiTro;

 IF @thaoTac<>'gui' THROW 50100,N'Thao tác không hợp lệ.',1;
 DECLARE @a INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.diemNoiDung')),@b INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.diemPhuongPhap')),@c INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.diemTuongTac')),@d INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.diemCongBang')),@nx NVARCHAR(4000)=JSON_VALUE(@duLieu,'$.nhanXet');
 IF @a IS NULL OR @b IS NULL OR @c IS NULL OR @d IS NULL OR @a NOT BETWEEN 1 AND 5 OR @b NOT BETWEEN 1 AND 5 OR @c NOT BETWEEN 1 AND 5 OR @d NOT BETWEEN 1 AND 5 OR LEN(ISNULL(@nx,N''))>1000 THROW 50100,N'Bốn tiêu chí cần điểm nguyên 1–5, nhận xét tối đa 1000 ký tự.',1;
 UPDATE dk SET diemNoiDung=@a,diemPhuongPhap=@b,diemTuongTac=@c,diemCongBang=@d,nhanXet=@nx,ngayDanhGia=SYSDATETIME() FROM dbo.DangKyHoc dk JOIN dbo.LopHocPhan l ON l.maLopHocPhan=dk.maLopHocPhan JOIN dbo.HocKy h ON h.maHocKy=l.maHocKy
 WHERE dk.maLopHocPhan=@lop AND dk.maSinhVien=@maNguoiThucHien AND dk.trangThai='DA_DANG_KY' AND dk.ngayDanhGia IS NULL AND SYSDATETIME() BETWEEN h.danhGiaTu AND h.danhGiaDen;
 IF @@ROWCOUNT=0 THROW 50109,N'Ngoài thời gian đánh giá, chưa đăng ký lớp hoặc đã gửi đánh giá.',1;

 COMMIT TRANSACTION;
 EXEC sys.sp_set_session_context @key=N'maNguoiDung',@value=NULL;
 EXEC sys.sp_set_session_context @key=N'vaiTro',@value=NULL;
 END TRY
 BEGIN CATCH
 IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
 EXEC sys.sp_set_session_context @key=N'maNguoiDung',@value=NULL;
 EXEC sys.sp_set_session_context @key=N'vaiTro',@value=NULL;
 THROW;
 END CATCH;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_XemHoatDong @maNguoiThucHien INT,@duLieu NVARCHAR(MAX)=N'{}'
AS
BEGIN

 SET NOCOUNT ON;
 DECLARE @vaiTro VARCHAR(20);
 SELECT @vaiTro=vaiTro FROM dbo.NguoiDung WHERE maNguoiDung=@maNguoiThucHien AND trangThai=1;
 IF @vaiTro IS NULL OR @vaiTro NOT IN ('CANBO','GIANGVIEN','SINHVIEN') THROW 50103,N'Bạn không có quyền thực hiện thao tác này.',1;
 IF ISNULL(ISJSON(@duLieu),0)<>1 THROW 50100,N'Dữ liệu không hợp lệ.',1;
 IF LEN(ISNULL(JSON_VALUE(@duLieu,'$.maLopHocPhan'),''))>20 OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maPhong'),''))>10
  OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maHocKy'),''))>10 THROW 50100,N'Mã quá dài.',1;
 DECLARE @lop VARCHAR(20)=JSON_VALUE(@duLieu,'$.maLopHocPhan'),@ky VARCHAR(10)=JSON_VALUE(@duLieu,'$.maHocKy'),
 @buoi INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maBuoiHoc')),@hd INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maHoatDong'));

 SELECT h.*,d.trangThai AS dangKyCuaToi,d.coMat AS coMatCuaToi,d.lyDoTuChoi FROM dbo.vw_HoatDongChiTiet h LEFT JOIN dbo.DangKyHoatDong d ON d.maHoatDong=h.maHoatDong AND d.maNguoiDung=@maNguoiThucHien
 WHERE @vaiTro='CANBO' OR h.trangThai<>'NHAP' AND (h.doiTuong IN ('TAT_CA',@vaiTro) OR d.maNguoiDung IS NOT NULL) ORDER BY h.batDau DESC;
 IF @vaiTro='CANBO' SELECT d.maHoatDong,d.maNguoiDung,n.hoTen,n.maHoSo,d.trangThai,d.lyDoTuChoi,d.coMat FROM dbo.DangKyHoatDong d JOIN dbo.NguoiDung n ON n.maNguoiDung=d.maNguoiDung WHERE d.maHoatDong=@hd ORDER BY n.hoTen;

END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_GhiHoatDong @maNguoiThucHien INT,@thaoTac VARCHAR(30),@duLieu NVARCHAR(MAX)
AS
BEGIN

 SET NOCOUNT ON;
 DECLARE @vaiTro VARCHAR(20);
 SELECT @vaiTro=vaiTro FROM dbo.NguoiDung WHERE maNguoiDung=@maNguoiThucHien AND trangThai=1;
 IF @vaiTro IS NULL OR @vaiTro NOT IN ('CANBO','GIANGVIEN','SINHVIEN') THROW 50103,N'Bạn không có quyền thực hiện thao tác này.',1;
 IF ISNULL(ISJSON(@duLieu),0)<>1 THROW 50100,N'Dữ liệu không hợp lệ.',1;
 IF LEN(ISNULL(JSON_VALUE(@duLieu,'$.maLopHocPhan'),''))>20 OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maPhong'),''))>10
  OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maHocKy'),''))>10 THROW 50100,N'Mã quá dài.',1;
 DECLARE @lop VARCHAR(20)=JSON_VALUE(@duLieu,'$.maLopHocPhan'),@ky VARCHAR(10)=JSON_VALUE(@duLieu,'$.maHocKy'),
 @buoi INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maBuoiHoc')),@hd INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maHoatDong'));

 SET XACT_ABORT ON;
 BEGIN TRY
 BEGIN TRANSACTION;
 DECLARE @lock INT;
 EXEC @lock=sys.sp_getapplock @Resource=N'QLGD_LopHocPhan_Lich',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
 IF @lock<0 THROW 50109,N'Dữ liệu đang được xử lý. Hãy thử lại.',1;
 EXEC sys.sp_set_session_context @key=N'maNguoiDung',@value=@maNguoiThucHien;
 EXEC sys.sp_set_session_context @key=N'vaiTro',@value=@vaiTro;

 DECLARE @now DATETIME2=SYSDATETIME(),@tt VARCHAR(20),@doiTuong VARCHAR(20),@max INT,@canDuyet BIT,@batDau DATETIME2,@ketThuc DATETIME2,@han DATETIME2,@so INT;
 IF @thaoTac IN ('tao','sua','trang-thai','duyet','diem-danh') AND @vaiTro<>'CANBO' THROW 50103,N'Chỉ cán bộ được quản lý hoạt động.',1;
 IF @thaoTac IN ('tao','sua')
 BEGIN
  DECLARE @ten NVARCHAR(4000)=JSON_VALUE(@duLieu,'$.tenHoatDong'),@diaDiem NVARCHAR(4000)=JSON_VALUE(@duLieu,'$.diaDiem'),@loai VARCHAR(30)=JSON_VALUE(@duLieu,'$.loaiHoatDong'),@moTa NVARCHAR(MAX)=JSON_VALUE(@duLieu,'$.moTa');
  SELECT @batDau=TRY_CONVERT(DATETIME2,JSON_VALUE(@duLieu,'$.batDau'),126),@ketThuc=TRY_CONVERT(DATETIME2,JSON_VALUE(@duLieu,'$.ketThuc'),126),@han=TRY_CONVERT(DATETIME2,JSON_VALUE(@duLieu,'$.hanDangKy'),126),@max=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.soLuongToiDa')),@doiTuong=JSON_VALUE(@duLieu,'$.doiTuong'),@canDuyet=CASE JSON_VALUE(@duLieu,'$.canDuyet') WHEN 'true' THEN 1 WHEN 'false' THEN 0 END;
  IF @ten IS NULL OR LEN(LTRIM(RTRIM(@ten))) NOT BETWEEN 1 AND 200 OR @diaDiem IS NULL OR LEN(LTRIM(RTRIM(@diaDiem))) NOT BETWEEN 1 AND 200 OR @loai IS NULL OR @loai NOT IN ('HOI_THAO','NGOAI_KHOA','VAN_NGHE','TINH_NGUYEN','KHAC') OR @doiTuong IS NULL OR @doiTuong NOT IN ('GIANGVIEN','SINHVIEN','TAT_CA') OR @canDuyet IS NULL OR @batDau IS NULL OR @ketThuc IS NULL OR @han IS NULL OR @han>@batDau OR @batDau>=@ketThuc OR @max<=0 OR (JSON_VALUE(@duLieu,'$.soLuongToiDa') IS NOT NULL AND @max IS NULL) THROW 50100,N'Thông tin hoặc thời gian hoạt động không hợp lệ.',1;
  IF @thaoTac='tao' INSERT dbo.HoatDong(tenHoatDong,loaiHoatDong,moTa,diaDiem,batDau,ketThuc,hanDangKy,soLuongToiDa,doiTuong,canDuyet,trangThai,maNguoiTao) VALUES(@ten,@loai,@moTa,@diaDiem,@batDau,@ketThuc,@han,@max,@doiTuong,@canDuyet,'NHAP',@maNguoiThucHien);
  ELSE
  BEGIN
   IF NOT EXISTS(SELECT 1 FROM dbo.HoatDong WHERE maHoatDong=@hd AND trangThai='NHAP') OR EXISTS(SELECT 1 FROM dbo.DangKyHoatDong WHERE maHoatDong=@hd) THROW 50109,N'Chỉ sửa hoạt động nháp chưa có đăng ký.',1;
   UPDATE dbo.HoatDong SET tenHoatDong=@ten,loaiHoatDong=@loai,moTa=@moTa,diaDiem=@diaDiem,batDau=@batDau,ketThuc=@ketThuc,hanDangKy=@han,soLuongToiDa=@max,doiTuong=@doiTuong,canDuyet=@canDuyet WHERE maHoatDong=@hd;
  END;
 END
 ELSE
 BEGIN
  SELECT @tt=trangThai,@doiTuong=doiTuong,@max=soLuongToiDa,@canDuyet=canDuyet,@batDau=batDau,@ketThuc=ketThuc,@han=hanDangKy FROM dbo.HoatDong WITH(UPDLOCK,HOLDLOCK) WHERE maHoatDong=@hd;
  IF @tt IS NULL THROW 50104,N'Không tìm thấy hoạt động.',1;
  IF @thaoTac='trang-thai'
  BEGIN
   DECLARE @moi VARCHAR(30)=JSON_VALUE(@duLieu,'$.trangThai');
   IF NOT((@tt='NHAP' AND @moi IN ('MO_DANG_KY','HUY')) OR (@tt='MO_DANG_KY' AND @moi IN ('DONG_DANG_KY','HUY')) OR (@tt='DONG_DANG_KY' AND @moi IN ('MO_DANG_KY','DA_DIEN_RA','HUY'))) THROW 50109,N'Chuyển trạng thái hoạt động không hợp lệ.',1;
   IF @moi='MO_DANG_KY' AND @now>@han OR @moi='DA_DIEN_RA' AND @now<@ketThuc THROW 50109,N'Chưa đến hoặc đã quá thời gian phù hợp.',1;
   UPDATE dbo.HoatDong SET trangThai=@moi WHERE maHoatDong=@hd;
  END
  ELSE IF @thaoTac IN ('dang-ky','huy')
  BEGIN
   IF @vaiTro NOT IN ('GIANGVIEN','SINHVIEN') THROW 50103,N'Chỉ giảng viên và sinh viên được đăng ký.',1;
   IF @tt<>'MO_DANG_KY' OR @now>@han THROW 50109,N'Đã đóng hoặc quá hạn đăng ký.',1;
   IF @thaoTac='dang-ky'
   BEGIN
    IF @doiTuong NOT IN ('TAT_CA',@vaiTro) THROW 50103,N'Không thuộc đối tượng tham gia.',1;
    IF EXISTS(SELECT 1 FROM dbo.DangKyHoatDong WHERE maHoatDong=@hd AND maNguoiDung=@maNguoiThucHien AND trangThai<>'DA_HUY') THROW 50109,N'Đã đăng ký hoặc đã bị từ chối.',1;
    IF @max IS NOT NULL AND (SELECT COUNT(*) FROM dbo.DangKyHoatDong WITH(UPDLOCK,HOLDLOCK) WHERE maHoatDong=@hd AND trangThai IN ('CHO_DUYET','DA_DUYET'))>=@max THROW 50109,N'Hoạt động đã hết chỗ.',1;
    IF EXISTS(SELECT 1 FROM dbo.DangKyHoatDong WHERE maHoatDong=@hd AND maNguoiDung=@maNguoiThucHien) UPDATE dbo.DangKyHoatDong SET trangThai=CASE WHEN @canDuyet=1 THEN 'CHO_DUYET' ELSE 'DA_DUYET' END,ngayDangKy=@now,lyDoTuChoi=NULL,coMat=NULL WHERE maHoatDong=@hd AND maNguoiDung=@maNguoiThucHien;
    ELSE INSERT dbo.DangKyHoatDong(maHoatDong,maNguoiDung,trangThai) VALUES(@hd,@maNguoiThucHien,CASE WHEN @canDuyet=1 THEN 'CHO_DUYET' ELSE 'DA_DUYET' END);
   END
   ELSE BEGIN
    UPDATE dbo.DangKyHoatDong SET trangThai='DA_HUY',coMat=NULL WHERE maHoatDong=@hd AND maNguoiDung=@maNguoiThucHien AND trangThai IN ('CHO_DUYET','DA_DUYET');
    IF @@ROWCOUNT=0 THROW 50109,N'Không có đăng ký có thể hủy.',1;
   END;
  END
  ELSE IF @thaoTac='duyet'
  BEGIN
   DECLARE @nd INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maNguoiDung')),@duyet BIT=CASE JSON_VALUE(@duLieu,'$.chapNhan') WHEN 'true' THEN 1 WHEN 'false' THEN 0 END,@lyDo NVARCHAR(4000)=JSON_VALUE(@duLieu,'$.lyDoTuChoi');
   IF @tt IN ('NHAP','HUY','DA_DIEN_RA') OR @now>=@batDau THROW 50109,N'Hoạt động không còn cho duyệt đăng ký.',1;
   IF @duyet IS NULL OR @duyet=0 AND (NULLIF(LTRIM(RTRIM(@lyDo)),N'') IS NULL OR LEN(@lyDo)>255) THROW 50100,N'Từ chối cần lý do tối đa 255 ký tự.',1;
   UPDATE dbo.DangKyHoatDong SET trangThai=CASE WHEN @duyet=1 THEN 'DA_DUYET' ELSE 'TU_CHOI' END,lyDoTuChoi=CASE WHEN @duyet=0 THEN @lyDo END WHERE maHoatDong=@hd AND maNguoiDung=@nd AND trangThai='CHO_DUYET';
   IF @@ROWCOUNT=0 THROW 50109,N'Đăng ký không còn chờ duyệt.',1;
  END
  ELSE IF @thaoTac='diem-danh'
  BEGIN
   IF @now<@batDau OR @tt IN ('NHAP','HUY') THROW 50109,N'Hoạt động chưa bắt đầu hoặc đã hủy.',1;
   DECLARE @ds TABLE(id INT,coMat BIT);
   INSERT @ds SELECT id,CASE coMat WHEN 'true' THEN 1 WHEN 'false' THEN 0 END FROM OPENJSON(@duLieu,'$.items') WITH(id INT '$.maNguoiDung',coMat NVARCHAR(10));
   IF NOT EXISTS(SELECT 1 FROM @ds) OR EXISTS(SELECT id FROM @ds GROUP BY id HAVING COUNT(*)>1) OR EXISTS(SELECT 1 FROM @ds s WHERE s.coMat IS NULL OR NOT EXISTS(SELECT 1 FROM dbo.DangKyHoatDong d WHERE d.maHoatDong=@hd AND d.maNguoiDung=s.id AND d.trangThai='DA_DUYET')) THROW 50100,N'Chỉ điểm danh người đã được duyệt.',1;
   UPDATE d SET coMat=s.coMat FROM dbo.DangKyHoatDong d JOIN @ds s ON s.id=d.maNguoiDung WHERE d.maHoatDong=@hd;
  END ELSE THROW 50100,N'Thao tác không hợp lệ.',1;
 END;

 COMMIT TRANSACTION;
 EXEC sys.sp_set_session_context @key=N'maNguoiDung',@value=NULL;
 EXEC sys.sp_set_session_context @key=N'vaiTro',@value=NULL;
 END TRY
 BEGIN CATCH
 IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
 EXEC sys.sp_set_session_context @key=N'maNguoiDung',@value=NULL;
 EXEC sys.sp_set_session_context @key=N'vaiTro',@value=NULL;
 THROW;
 END CATCH;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_XemBaoCao @maNguoiThucHien INT,@duLieu NVARCHAR(MAX)=N'{}'
AS
BEGIN

 SET NOCOUNT ON;
 DECLARE @vaiTro VARCHAR(20);
 SELECT @vaiTro=vaiTro FROM dbo.NguoiDung WHERE maNguoiDung=@maNguoiThucHien AND trangThai=1;
 IF @vaiTro IS NULL OR @vaiTro NOT IN ('CANBO') THROW 50103,N'Bạn không có quyền thực hiện thao tác này.',1;
 IF ISNULL(ISJSON(@duLieu),0)<>1 THROW 50100,N'Dữ liệu không hợp lệ.',1;
 IF LEN(ISNULL(JSON_VALUE(@duLieu,'$.maLopHocPhan'),''))>20 OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maPhong'),''))>10
  OR LEN(ISNULL(JSON_VALUE(@duLieu,'$.maHocKy'),''))>10 THROW 50100,N'Mã quá dài.',1;
 DECLARE @lop VARCHAR(20)=JSON_VALUE(@duLieu,'$.maLopHocPhan'),@ky VARCHAR(10)=JSON_VALUE(@duLieu,'$.maHocKy'),
 @buoi INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maBuoiHoc')),@hd INT=TRY_CONVERT(INT,JSON_VALUE(@duLieu,'$.maHoatDong'));

 SELECT l.maHocKy,m.maKhoa,l.maGiangVien,g.hoTen,COUNT(*) AS soLop,
 SUM((SELECT_COUNT.siSo)) AS tongLuotDangKy,SUM(SELECT_COUNT.soTiet) AS tongTiet
 FROM dbo.LopHocPhan l JOIN dbo.MonHoc m ON m.maMonHoc=l.maMonHoc LEFT JOIN dbo.NguoiDung g ON g.maNguoiDung=l.maGiangVien
 CROSS APPLY(SELECT (SELECT COUNT(*) FROM dbo.DangKyHoc d WHERE d.maLopHocPhan=l.maLopHocPhan AND d.trangThai='DA_DANG_KY') AS siSo,
 ISNULL((SELECT SUM(CONVERT(INT,b.soTiet)) FROM dbo.BuoiHoc b WHERE b.maLopHocPhan=l.maLopHocPhan AND b.trangThai<>'NGHI'),0) AS soTiet) SELECT_COUNT
 WHERE l.trangThai<>'HUY' AND (@ky IS NULL OR l.maHocKy=@ky) GROUP BY l.maHocKy,m.maKhoa,l.maGiangVien,g.hoTen;
 SELECT h.loaiHoatDong,YEAR(h.batDau) AS nam,MONTH(h.batDau) AS thang,COUNT(DISTINCT h.maHoatDong) AS soHoatDong,
 COUNT(d.maNguoiDung) AS soDangKy,SUM(CASE WHEN d.coMat=1 THEN 1 ELSE 0 END) AS soCoMat,
 CAST(100.0*SUM(CASE WHEN d.coMat=1 THEN 1 ELSE 0 END)/NULLIF(SUM(CASE WHEN d.trangThai='DA_DUYET' THEN 1 ELSE 0 END),0) AS DECIMAL(5,2)) AS tyLeCoMat
 FROM dbo.HoatDong h LEFT JOIN dbo.DangKyHoatDong d ON d.maHoatDong=h.maHoatDong AND d.trangThai<>'DA_HUY'
 WHERE h.trangThai<>'HUY' GROUP BY h.loaiHoatDong,YEAR(h.batDau),MONTH(h.batDau) ORDER BY nam DESC,thang DESC;

END;
GO

CREATE OR ALTER TRIGGER dbo.trg_DangKyHoc_DiemVaLichSu ON dbo.DangKyHoc AFTER INSERT,UPDATE AS
BEGIN
 SET NOCOUNT ON;
 IF TRIGGER_NESTLEVEL(OBJECT_ID('dbo.trg_DangKyHoc_DiemVaLichSu'))>1 RETURN;
 IF EXISTS(SELECT 1 FROM inserted i JOIN deleted d ON d.maDangKy=i.maDangKy WHERE
 (d.diemQuaTrinh IS NOT NULL AND (i.diemQuaTrinh IS NULL OR i.diemQuaTrinh<>d.diemQuaTrinh)) OR
 (d.diemCuoiKy IS NOT NULL AND (i.diemCuoiKy IS NULL OR i.diemCuoiKy<>d.diemCuoiKy)))
 BEGIN
  IF ISNULL(CONVERT(VARCHAR(20),SESSION_CONTEXT(N'vaiTro')),'')<>'CANBO' OR NOT EXISTS(SELECT 1 FROM dbo.NguoiDung WHERE maNguoiDung=TRY_CONVERT(INT,SESSION_CONTEXT(N'maNguoiDung')) AND vaiTro='CANBO' AND trangThai=1) THROW 50103,N'Chỉ cán bộ được sửa điểm đã nhập.',1;
  INSERT dbo.LichSuSuaDiem(maDangKy,diemQuaTrinhCu,diemCuoiKyCu,diemQuaTrinhMoi,diemCuoiKyMoi,maNguoiSua)
  SELECT i.maDangKy,d.diemQuaTrinh,d.diemCuoiKy,i.diemQuaTrinh,i.diemCuoiKy,TRY_CONVERT(INT,SESSION_CONTEXT(N'maNguoiDung')) FROM inserted i JOIN deleted d ON d.maDangKy=i.maDangKy
  WHERE (d.diemQuaTrinh IS NOT NULL AND (i.diemQuaTrinh IS NULL OR i.diemQuaTrinh<>d.diemQuaTrinh)) OR (d.diemCuoiKy IS NOT NULL AND (i.diemCuoiKy IS NULL OR i.diemCuoiKy<>d.diemCuoiKy));
 END;
 IF EXISTS(SELECT 1 FROM inserted i JOIN dbo.LopHocPhan l ON l.maLopHocPhan=i.maLopHocPhan WHERE l.daKhoaDiem=1 AND (i.diemQuaTrinh IS NULL OR i.diemCuoiKy IS NULL)) THROW 50109,N'Không xóa trống điểm của lớp đã khóa.',1;
 UPDATE d SET diemTongKet=CASE WHEN i.diemQuaTrinh IS NULL OR i.diemCuoiKy IS NULL THEN NULL ELSE ROUND(i.diemQuaTrinh*m.tyLeQuaTrinh+i.diemCuoiKy*m.tyLeCuoiKy,1) END
 FROM dbo.DangKyHoc d JOIN inserted i ON i.maDangKy=d.maDangKy JOIN dbo.LopHocPhan l ON l.maLopHocPhan=d.maLopHocPhan JOIN dbo.MonHoc m ON m.maMonHoc=l.maMonHoc;
END;
GO
CREATE OR ALTER TRIGGER dbo.trg_LichSuSuaDiem_ChanSuaXoa ON dbo.LichSuSuaDiem INSTEAD OF UPDATE,DELETE AS
BEGIN
 THROW 50103,N'Không được sửa hoặc xóa lịch sử điểm.',1;
END;
GO
CREATE OR ALTER TRIGGER dbo.trg_DangKyHoc_KhoaDanhGia ON dbo.DangKyHoc AFTER UPDATE AS
BEGIN
 SET NOCOUNT ON;
 IF EXISTS(SELECT 1 FROM inserted i JOIN deleted d ON i.maDangKy=d.maDangKy WHERE d.ngayDanhGia IS NOT NULL AND
 (ISNULL(i.diemNoiDung,0)<>ISNULL(d.diemNoiDung,0) OR ISNULL(i.diemPhuongPhap,0)<>ISNULL(d.diemPhuongPhap,0) OR ISNULL(i.diemTuongTac,0)<>ISNULL(d.diemTuongTac,0) OR ISNULL(i.diemCongBang,0)<>ISNULL(d.diemCongBang,0) OR ISNULL(i.nhanXet,N'')<>ISNULL(d.nhanXet,N'') OR i.ngayDanhGia IS NULL OR i.ngayDanhGia<>d.ngayDanhGia)) THROW 50109,N'Không sửa đánh giá đã gửi.',1;
END;
GO

CREATE OR ALTER TRIGGER dbo.trg_BuoiHoc_ChanTrung ON dbo.BuoiHoc AFTER INSERT,UPDATE AS
BEGIN
 SET NOCOUNT ON;
 IF EXISTS(SELECT 1 FROM inserted i JOIN dbo.LopHocPhan l ON l.maLopHocPhan=i.maLopHocPhan JOIN dbo.PhongHoc p ON p.maPhong=i.maPhong WHERE i.trangThai<>'NGHI' AND (p.trangThai=0 OR p.sucChua<l.siSoToiDa)) THROW 50109,N'Phòng đã ngừng sử dụng hoặc không đủ sức chứa.',1;
 IF EXISTS(SELECT 1 FROM inserted i JOIN dbo.LopHocPhan li ON li.maLopHocPhan=i.maLopHocPhan
 JOIN dbo.BuoiHoc b WITH(UPDLOCK,HOLDLOCK) ON b.maBuoiHoc<>i.maBuoiHoc AND b.ngayHoc=i.ngayHoc AND i.tietBatDau<b.tietBatDau+b.soTiet AND b.tietBatDau<i.tietBatDau+i.soTiet
 JOIN dbo.LopHocPhan lb ON lb.maLopHocPhan=b.maLopHocPhan
 WHERE i.trangThai<>'NGHI' AND b.trangThai<>'NGHI' AND li.trangThai<>'HUY' AND lb.trangThai<>'HUY' AND (i.maPhong=b.maPhong OR li.maGiangVien=lb.maGiangVien OR i.maLopHocPhan=b.maLopHocPhan)) THROW 50109,N'Trùng lịch phòng, lớp hoặc giảng viên.',1;
END;
GO
CREATE OR ALTER TRIGGER dbo.trg_DangKyHoc_ChanVuotSiSo ON dbo.DangKyHoc AFTER INSERT,UPDATE AS
BEGIN
 SET NOCOUNT ON;
 IF EXISTS(SELECT 1 FROM inserted i JOIN dbo.NguoiDung n ON n.maNguoiDung=i.maSinhVien WHERE n.vaiTro<>'SINHVIEN') THROW 50103,N'Người đăng ký học phải là sinh viên.',1;
 IF EXISTS(SELECT 1 FROM dbo.LopHocPhan l JOIN (SELECT DISTINCT maLopHocPhan FROM inserted) a ON a.maLopHocPhan=l.maLopHocPhan
 WHERE (SELECT COUNT(*) FROM dbo.DangKyHoc d WITH(READCOMMITTEDLOCK) WHERE d.maLopHocPhan=l.maLopHocPhan AND d.trangThai='DA_DANG_KY')>l.siSoToiDa) THROW 50109,N'Số đăng ký vượt sĩ số tối đa.',1;
END;
GO
CREATE OR ALTER TRIGGER dbo.trg_DiemDanh_KiemTraVaiTro ON dbo.DiemDanh AFTER INSERT,UPDATE AS
BEGIN
 SET NOCOUNT ON;
 IF EXISTS(SELECT 1 FROM inserted i JOIN dbo.BuoiHoc b ON b.maBuoiHoc=i.maBuoiHoc JOIN dbo.NguoiDung n ON n.maNguoiDung=i.maSinhVien
 WHERE n.vaiTro<>'SINHVIEN' OR NOT EXISTS(SELECT 1 FROM dbo.DangKyHoc d WHERE d.maLopHocPhan=b.maLopHocPhan AND d.maSinhVien=i.maSinhVien AND d.trangThai='DA_DANG_KY')) THROW 50103,N'Sinh viên điểm danh phải có đăng ký lớp còn hiệu lực.',1;
END;
GO
CREATE OR ALTER TRIGGER dbo.trg_HoatDong_KiemTraVaiTro ON dbo.HoatDong AFTER INSERT,UPDATE AS
BEGIN
 SET NOCOUNT ON;
 IF EXISTS(SELECT 1 FROM inserted i JOIN dbo.NguoiDung n ON n.maNguoiDung=i.maNguoiTao WHERE n.vaiTro<>'CANBO') THROW 50103,N'Người tạo hoạt động phải là cán bộ.',1;
END;
GO
CREATE OR ALTER TRIGGER dbo.trg_DangKyHoatDong_KiemTraVaiTro ON dbo.DangKyHoatDong AFTER INSERT,UPDATE AS
BEGIN
 SET NOCOUNT ON;
 IF EXISTS(SELECT 1 FROM inserted i JOIN dbo.NguoiDung n ON n.maNguoiDung=i.maNguoiDung JOIN dbo.HoatDong h ON h.maHoatDong=i.maHoatDong
 WHERE n.vaiTro NOT IN ('SINHVIEN','GIANGVIEN') OR h.doiTuong NOT IN ('TAT_CA',n.vaiTro) OR i.coMat IS NOT NULL AND i.trangThai<>'DA_DUYET') THROW 50103,N'Đối tượng tham gia hoặc điểm danh hoạt động không hợp lệ.',1;
 IF EXISTS(SELECT 1 FROM dbo.HoatDong h JOIN (SELECT DISTINCT maHoatDong FROM inserted) a ON a.maHoatDong=h.maHoatDong WHERE h.soLuongToiDa IS NOT NULL
 AND (SELECT COUNT(*) FROM dbo.DangKyHoatDong d WITH(READCOMMITTEDLOCK) WHERE d.maHoatDong=h.maHoatDong AND d.trangThai IN ('CHO_DUYET','DA_DUYET'))>h.soLuongToiDa) THROW 50109,N'Hoạt động đã vượt số chỗ.',1;
END;
GO
