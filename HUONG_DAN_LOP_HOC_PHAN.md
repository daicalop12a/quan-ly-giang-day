> Cập nhật: bản 06/07 đã bổ sung các màn hình nghiệp vụ. Các ghi chú "bước tiếp theo" bên dưới mô tả đợt 05. Xem HUONG_DAN_NGHIEP_VU.md để áp dụng bản mới.

# Quản lý lớp học phần và phân công giảng viên

## Áp dụng bản cập nhật

1. Dừng BE/FE bằng Ctrl+C. Chạy công cụ `AP_DUNG_LOP_HOC_PHAN.ps1` với `TargetPath` là thư mục repo có hai thư mục backend và frontend. Công cụ kiểm tra SHA256 của file gốc, sao lưu trước khi chép và dừng nếu phát hiện bạn đã sửa thêm. Không sửa `.env`, không chạy SQL, không commit/push.
2. Trong SSMS, mở `database/05_lop_hoc_phan.sql` và chạy toàn bộ bằng F5 trên SQL Server chứa `QuanLyGiangDay_V2`. Cần đã chạy các script 02, 03, 04 trước đó. Script 05 chỉ tạo/cập nhật 4 view, 6 procedure và 1 trigger; không thêm/xóa bảng, không nạp dữ liệu mẫu, không đổi cấu hình database.
3. Khởi động BE: trong backend chạy `npm.cmd start`. Terminal riêng: trong frontend chạy `npm.cmd run dev`. Không có thư viện mới, không chạy lại seed.
4. Đăng nhập tài khoản cán bộ hiện có, ví dụ `demo_canbo`, dùng mật khẩu đã tạo trước đó. Chọn **Lớp học phần** ở menu Giảng dạy.

## Kiểm thử trên web

1. Chuẩn bị ít nhất một khoa đang hoạt động, một môn thuộc khoa đó và một học kỳ bằng tài khoản cán bộ. Quản trị tạo tài khoản giảng viên nếu chưa có.
2. Cán bộ chọn **Tạo lớp học phần**: nhập mã `CSDL_01`, chọn môn và học kỳ thực tế, nhập sĩ số 40, chọn giảng viên. Có thể để Chưa phân công. Lưu thành công phải thấy lớp ở trạng thái Mới tạo.
3. Tạo lại cùng mã: phải báo trùng. Bỏ trống môn hoặc nhập sĩ số âm/số lẻ: bị từ chối.
4. Chọn **Sửa**, đổi sĩ số 40 → 45. Mã lớp không sửa được. Đổi môn/học kỳ chỉ được khi lớp mới tạo và chưa có bất kỳ buổi học/đăng ký nào, kể cả đăng ký đã hủy. Không được hạ sĩ số dưới số đăng ký còn hiệu lực hoặc nâng quá sức chứa phòng của buổi học không nghỉ.
5. Chọn **Phân công** để giao/đổi giảng viên. Chỉ chọn tài khoản GIANGVIEN đang hoạt động. Mỗi lớp có một giảng viên; hệ thống lưu người phân công và thời điểm. Nếu đổi sang giảng viên có buổi dạy trùng ngày, giao tiết với lớp khác, SQL từ chối. Chỉ gỡ phân công ở trạng thái Mới tạo.
6. Đăng xuất cán bộ, đăng nhập đúng tài khoản giảng viên được giao: mở **Lớp tôi phụ trách**, phải thấy lớp vừa tạo và không có nút tạo/sửa/phân công/trạng thái. Giảng viên khác không thấy lớp đó. QTV và sinh viên không có quyền truy cập chức năng lớp ở giai đoạn này.
7. Cán bộ có thể tìm theo mã lớp/tên môn/giảng viên, lọc mã học kỳ và trạng thái, xem từng trang 10 dòng.
8. Thử **Trạng thái → Mở đăng ký** khi chưa có buổi học: phải bị chặn. Đây là điều kiện BR02 của đặc tả. Chức năng xếp lịch chưa có trong đợt này; không tự thêm buổi giả để bỏ qua điều kiện.
9. Với lớp thử chưa có sinh viên đăng ký, có thể chuyển sang Đã hủy. Lớp được giữ trong danh sách; không xóa dữ liệu. Lớp hủy/kết thúc không sửa hay mở lại bằng chức năng này.

## Quy trình trạng thái

- Mới tạo → Mở đăng ký hoặc Đã hủy.
- Mở đăng ký → Mới tạo, Đang học hoặc Đã hủy.
- Đang học → Kết thúc hoặc Đã hủy.
- Kết thúc / Đã hủy: chỉ xem.

Mở đăng ký và bắt đầu học yêu cầu giảng viên, môn và khoa còn hoạt động, có ít nhất một buổi không nghỉ. Đưa về Mới tạo hoặc hủy lớp yêu cầu không còn đăng ký DA_DANG_KY. Không tự động hủy đăng ký của sinh viên. Lớp đã khóa điểm không sửa thông tin/phân công; chỉ cho chuyển sang Kết thúc.

## Mã nguồn và luồng dữ liệu

Giao diện Next.js gửi JSON kèm cookie đăng nhập → Express xác thực vai trò → gọi procedure có tham số → SQL kiểm tra nghiệp vụ trong giao tác → trả kết quả để giao diện tải lại danh sách.

| File | Nội dung |
| --- | --- |
| backend/classes.js | API lớp, kiểm tra kiểu/độ dài, chỉ nhận trường được phép; mã người thao tác luôn lấy từ phiên đăng nhập |
| backend/app.js | Gắn router và chuyển lỗi SQL thành HTTP 400/403/404/409 |
| database/05_lop_hoc_phan.sql | View danh sách, procedure đọc/ghi, kiểm tra vai trò và nghiệp vụ, trigger kiểm tra đúng vai trò người phân công |
| frontend/app/components/class-management.tsx | Danh sách, tìm/lọc/phân trang, biểu mẫu tạo/sửa/phân công/trạng thái |
| frontend/app/lop-hoc-phan/page.tsx | Trang /lop-hoc-phan |
| frontend/app/classes.css | Bố cục biểu mẫu và bảng |
| frontend/app/components/navigation.tsx, app-shell.tsx, home-dashboard.tsx | Menu, chặn trang và lối vào theo vai trò |
| backend/classes.test.js, backend/testing/class-store.js | Kiểm thử HTTP với SQL giả lập |

Đọc danh sách qua `vw_LopHocPhanChiTiet` trong `usp_LayDanhSachLopHocPhan`. SQL tự lấy vai trò hiện tại; nếu là GIANGVIEN thì lọc `maGiangVien = @maNguoiThucHien`. Không nhận mã giảng viên từ query để quyết định quyền xem.

Ghi qua `usp_TaoLopHocPhan`, `usp_SuaLopHocPhan`, `usp_PhanCongGiangVien`, `usp_DoiTrangThaiLopHocPhan`. Các procedure dùng `SET XACT_ABORT ON`, TRY/CATCH, giao tác và khóa khi kiểm tra dữ liệu liên quan. Một application lock `QLGD_LopHocPhan_Lich` tuần tự hóa các thao tác ghi lớp trong đồ án quy mô nhỏ; các module xếp lịch/đăng ký tiếp theo phải phối hợp cùng quy ước khóa. Chưa triển khai Row-Level Security/session context hay phân quyền SQL role toàn hệ thống ở đợt này; quyền hiện tại được kiểm tra ở API và procedure.

## Kết quả xác minh và giới hạn

- 25 bài kiểm tra backend đã qua, gồm 6 bài mới kiểm tra đầu vào, phân quyền, mã người thao tác, phân trang, lọc lớp giảng viên và phản hồi lỗi SQL.
- Build frontend thành công. Các file giao diện được thay đổi đã qua lint. Lệnh lint toàn dự án còn lỗi/cảnh báo có sẵn ở account-management.tsx, auth-provider.tsx và catalog-page.tsx.
- Đã kiểm tra tạo lớp, sửa sĩ số, biểu mẫu phân công/trạng thái và trang giảng viên trên trình duyệt với SQL giả lập.
- Script SQL được TSql160Parser kiểm tra không có lỗi cú pháp. Chưa chạy procedure/trigger trên SQL Server thật do không kết nối được máy chủ trong môi trường kiểm thử. Các kiểm tra giả lập không chứng minh được khóa/giao tác SQL; cần thực hiện các bước web ở trên trên database thật.
- Chưa có xếp lịch, đăng ký học, điểm danh hay nhập điểm trong đợt này.

## Câu hỏi khi bảo vệ

- **Vì sao không thêm bảng phân công?** Mỗi lớp chỉ có một giảng viên hiện tại, nên ba cột maGiangVien/ngayPhanCong/maNguoiPhanCong đã đáp ứng mô hình hiện có. Không có lịch sử phân công riêng trong bản này.
- **Vì sao giảng viên không xem lớp người khác bằng cách sửa URL?** API không tin mã người thao tác do client gửi; procedure dùng mã từ phiên và tự lọc lớp được phân công.
- **Vì sao kiểm tra cả API lẫn SQL?** API báo lỗi kiểu dữ liệu sớm; SQL bảo vệ quy tắc nghiệp vụ và dữ liệu trong giao tác.
- **Vì sao hai buổi trùng tiết?** Cùng ngày, không nghỉ, khoảng tiết giao nhau khi a.tietBatDau < b.tietBatDau + b.soTiet và ngược lại.
- **Vì sao không xóa lớp?** Giữ các liên kết buổi học/đăng ký/điểm; chỉ chuyển trạng thái theo quy trình.
