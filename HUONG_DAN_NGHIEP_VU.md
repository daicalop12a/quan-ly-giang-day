# Các nghiệp vụ giảng dạy và hoạt động

## Áp dụng

Bản này nối tiếp commit b418df4, giữ database QuanLyGiangDay_V2 và các bảng hiện tại. Không có AI, không cài thêm thư viện.

1. Dừng BE và FE. Chạy AP_DUNG_NGHIEP_VU.ps1 với TargetPath là thư mục repo. Công cụ sao lưu source trước khi chép, dừng nếu file gốc có thay đổi khác, giữ nguyên .env, không chạy SQL hoặc commit/push.
2. Mở SSMS bằng `C:\Program Files\Microsoft SQL Server Management Studio 22\Release\Common7\IDE\SSMS.exe` nếu shortcut cũ hỏng. Backup database bằng Tasks → Back Up trước khi áp dụng các đối tượng SQL mới.
3. Đã có các script 02–05: chạy toàn bộ database/06_nghiep_vu.sql, sau đó database/07_cap_nhat_tai_khoan.sql. Hai script tạo/cập nhật view, procedure, trigger; không tạo lại bảng hay nạp dữ liệu demo. Nếu SQL báo lỗi, dừng và xử lý lỗi trước khi dùng giao diện mới.
4. Backend: npm.cmd start. Frontend: npm.cmd run dev. Đăng nhập lại bằng tài khoản đã có. Không chạy lại seed.

## Các màn hình

| Vai trò | Chức năng |
| --- | --- |
| Quản trị | Giữ màn hình tạo tài khoản; thêm Sửa và khóa tài khoản: cập nhật hồ sơ/gán vai trò, khóa/mở, đặt lại mật khẩu |
| Cán bộ | Lịch học: xếp theo thứ/khoảng ngày, điều chỉnh ngày/phòng/tiết, báo nghỉ, dạy bù; xem điểm danh và điểm; sửa điểm có lịch sử; tạo/sửa/mở/đóng/hủy hoạt động, duyệt người tham gia, điểm danh; báo cáo |
| Giảng viên | Lịch dạy, điểm danh buổi thuộc lớp được giao; nhập ô điểm còn trống, khóa điểm; xem đánh giá tổng hợp lớp mình; đăng ký/hủy hoạt động |
| Sinh viên | Đăng ký/hủy học phần, xem lịch học, điểm danh của mình; xem điểm sau khi khóa; gửi đánh giá một lần; đăng ký/hủy hoạt động |
| Tất cả | Cập nhật hồ sơ: họ tên/email/điện thoại; giữ màn hình tự đổi mật khẩu và đăng xuất |

Các bảng có thể cuộn ngang. Mã lớp và mã phòng lấy ở các màn hình danh mục/lớp hiện có. Bộ lọc mã lớp và mã học kỳ để trống để xem tất cả dữ liệu có quyền xem. Mỗi trang hiển thị tối đa 20 dòng; tìm kiếm lọc trong dữ liệu đã tải.

## Kiểm thử theo thứ tự

### 1. Chuẩn bị và lịch học

1. QTV tạo ít nhất một giảng viên và hai sinh viên có hồ sơ hợp lệ.
2. Cán bộ tạo khoa, môn, phòng đủ sức chứa, học kỳ. Khi kiểm thử, đặt thời gian đăng ký và đánh giá bao gồm thời điểm hiện tại; ngày học nằm trong khoảng bắt đầu/kết thúc học kỳ. Không đổi giờ máy để kiểm thử.
3. Tạo lớp và phân công giảng viên. Vào Lịch học / lịch dạy → Xếp lịch: nhập mã lớp, phòng, khoảng ngày, thứ (2–7, chủ nhật là 8), tiết bắt đầu và số tiết. Muốn thêm một buổi dạy bù, chọn cùng một ngày cho Từ/Đến, đúng thứ và đánh dấu dạy bù.
4. Thử lịch cùng phòng hoặc giảng viên giao tiết: phải bị chặn. Phòng quá nhỏ/ngừng hoạt động cũng bị chặn. Lịch không trùng phải hiện trong danh sách.
5. Điều chỉnh một buổi chưa qua ngày và chưa điểm danh; chọn Nghỉ để báo nghỉ hoặc đổi phòng/ngày/tiết. Các kiểm tra trùng áp dụng lại, kể cả trùng lịch sinh viên đã đăng ký.

### 2. Đăng ký học

1. Cán bộ chuyển lớp Mới tạo → Mở đăng ký. Phải có giảng viên và buổi không nghỉ.
2. Sinh viên vào Đăng ký học → Đăng ký. Thử đăng ký lại cùng lớp, lớp khác cùng môn/học kỳ, lớp trùng lịch và lớp hết chỗ: SQL phải từ chối.
3. Đăng ký hợp lệ làm tăng sĩ số. Hủy trong thời gian còn mở đăng ký làm giảm sĩ số; đăng ký lại khôi phục dòng cũ, không tạo dòng trùng.
4. Sinh viên chỉ thấy lịch các lớp mình đang đăng ký. Giảng viên chỉ thấy lịch mình dạy. Cán bộ thấy tất cả.

### 3. Điểm danh

1. Cán bộ chuyển lớp Mở đăng ký → Đang học.
2. Chọn một buổi có ngày hôm nay hoặc đã đến ngày học và không nghỉ.
3. Giảng viên vào Điểm danh → Xem điểm danh → Lưu điểm danh. Chọn trạng thái cho toàn bộ sinh viên rồi lưu. Không tự mặc định mọi người có mặt.
4. Thử giảng viên khác, buổi tương lai/báo nghỉ: phải bị chặn. Sinh viên vào cùng màn hình chỉ thấy thông tin của mình; cán bộ chỉ xem.

### 4. Điểm và lịch sử

1. Giảng viên mở Bảng điểm → Nhập điểm từng sinh viên. Điểm 0–10, một số thập phân; có thể nhập từng thành phần. Ô đã có điểm bị khóa với giảng viên.
2. Điểm tổng kết do trigger tính theo tỷ lệ môn học. Thiếu một thành phần thì điểm tổng kết trống.
3. Thử Khóa điểm khi còn sinh viên thiếu điểm: phải bị chặn. Đủ điểm rồi khóa bằng mã lớp.
4. Sinh viên chưa thấy điểm trước khi khóa; sau khóa thấy điểm. Giảng viên không nhập thêm khi đã khóa.
5. Cán bộ sửa một điểm → bảng lịch sử bên dưới có điểm cũ/mới, người sửa, thời gian. Bản ghi lịch sử không được sửa/xóa.
6. Hai cửa sổ cán bộ mở cùng một bản ghi: cửa sổ A sửa rồi lưu; cửa sổ B lưu bản cũ phải báo dữ liệu đã thay đổi, yêu cầu tải lại. PhienBan của DangKyHoc dùng cho kiểm tra này.

### 5. Đánh giá

1. Sinh viên có đăng ký còn hiệu lực, trong thời gian đánh giá: chọn Đánh giá, chấm đủ bốn tiêu chí nguyên 1–5, nhận xét tối đa 1000 ký tự.
2. Gửi lần hai hoặc ngoài thời gian: bị chặn. Trigger không cho sửa các tiêu chí/nhận xét đã gửi.
3. Giảng viên chỉ nhận số lượt và trung bình tiêu chí của lớp mình; không có tên, mã sinh viên hay nhận xét để lần ra người đánh giá. Cán bộ xem tổng hợp tất cả.

### 6. Hoạt động

1. Cán bộ tạo hoạt động nháp: hạn đăng ký ≤ bắt đầu < kết thúc; số chỗ trống là không giới hạn. Chọn đối tượng và có cần duyệt hay không.
2. Chỉ sửa thông tin hoạt động nháp chưa phát sinh đăng ký. Chuyển trạng thái Mở đăng ký khi chưa quá hạn.
3. Giảng viên/sinh viên đúng đối tượng đăng ký. Hoạt động cần duyệt → Chờ duyệt; không cần duyệt → Đã duyệt. Chỗ được tính cả chờ duyệt và đã duyệt.
4. Thử sai đối tượng, quá hạn, trùng đăng ký hoặc hết chỗ: phải bị từ chối. Người tham gia hủy khi còn mở và chưa quá hạn.
5. Cán bộ chọn Người đăng ký → Duyệt / từ chối. Từ chối phải có lý do; chỉ duyệt trước khi bắt đầu.
6. Khi đã đến thời gian bắt đầu, cán bộ điểm danh người Đã duyệt. Chọn rõ Có mặt hoặc Vắng, không tự mặc định.
7. Đóng đăng ký trước khi chuyển Đã diễn ra; chỉ đánh dấu đã diễn ra khi qua thời điểm kết thúc. Hủy hoạt động giữ nguyên dữ liệu đăng ký để tra cứu.

### 7. Tài khoản và báo cáo

1. QTV mở Sửa và khóa tài khoản. Thử cập nhật, khóa rồi đăng nhập lại: tài khoản khóa không đăng nhập được và phiên cũ mất quyền ở request tiếp theo.
2. Không tự khóa hoặc tự đổi vai trò của tài khoản quản trị đang dùng. Tài khoản đã tham gia nghiệp vụ không đổi vai trò, tránh phá liên kết; vẫn sửa thông tin và khóa/mở được.
3. Đặt lại mật khẩu là thao tác QTV thực hiện thủ công. Mật khẩu được bcrypt trước khi gửi SQL; API không trả hash. Tài khoản bị đổi mật khẩu phải đăng nhập lại.
4. Mọi vai trò sửa được họ tên/email/điện thoại của chính mình; không tự đổi vai trò, mã hồ sơ hoặc khoa.
5. Cán bộ vào Báo cáo: thống kê lớp/lượt đăng ký/tổng tiết theo khoa, học kỳ và giảng viên; hoạt động theo loại/tháng và tỷ lệ có mặt của người đã duyệt.

## Luồng và file chính

Giao diện → requestApi có cookie/header ứng dụng → middleware xác thực vai trò → API gọi procedure cố định, truyền mã người thao tác từ phiên → SQL kiểm tra người dùng/quyền, nghiệp vụ và giao tác → trả kết quả, tải lại bảng.

- backend/operations.js: danh sách endpoint/role, kiểm tra kiểu dữ liệu, băm mật khẩu đặt lại, thử lại tối đa 3 lần riêng lỗi deadlock 1205.
- database/06_nghiep_vu.sql: view và procedure giảng dạy/hoạt động/báo cáo; trigger trùng lịch, sĩ số, tính/lưu lịch sử điểm, khóa đánh giá và vai trò tham gia.
- database/07_cap_nhat_tai_khoan.sql: xem/sửa/khóa/đặt lại mật khẩu và tự cập nhật hồ sơ.
- frontend/app/components/operation-page.tsx: bảng, bộ lọc, biểu mẫu theo vai trò và bảng nhập điểm/điểm danh.
- frontend/app/lib/operations.ts: nhãn và các trường biểu mẫu.
- frontend/app/nghiep-vu/[module]/page.tsx: các trang nghiệp vụ, giữ nguyên các trang cũ.

## Kết quả kiểm tra và giới hạn cần biết

Source đã qua kiểm tra backend/API với SQL giả lập, build frontend và lint; SQL qua bộ phân tích cú pháp TSql160Parser. Đã thử gửi biểu mẫu hoạt động và kiểm tra form xếp lịch trên trình duyệt giả lập. Chưa chạy procedure/trigger trên SQL Server thật vì môi trường kiểm thử không kết nối được máy chủ; vì vậy chưa thể xác nhận hoàn tất kiểm thử nghiệp vụ/giao tác. Hãy làm các bước trên trước khi dùng để báo cáo.

Các thao tác ghi mới dùng giao tác và application lock chung QLGD_LopHocPhan_Lich để phối hợp với script 05; phù hợp quy mô đồ án nhỏ, đánh đổi tốc độ xử lý đồng thời. Session context được đặt và xóa bên trong procedure ghi để trigger biết người sửa. Quyền đọc được lọc trong procedure. Chưa triển khai RLS, SQL role riêng cho từng vai trò, bộ script minh họa 5 tranh chấp, TVP hay các truy vấn PIVOT/ROLLUP/RANK theo toàn bộ yêu cầu kỹ thuật của đặc tả; các phần đó cần hoàn thiện riêng nếu giáo viên chấm đúng các kỹ thuật này. Bản này dùng JSON/bulk JSON truyền vào procedure, không kết nối Gemini.

Không chạy seed hoặc tạo lại database để áp dụng bản này.
