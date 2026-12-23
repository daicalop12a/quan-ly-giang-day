# Tạo tài khoản

1. Dừng backend và frontend trước khi áp dụng bản cập nhật.
2. Chạy AP_DUNG_TAI_KHOAN.ps1 với TargetPath là thư mục repo có backend và frontend. Công cụ kiểm tra file đã sửa, sao lưu trước khi chép; không sửa .env, không chạy SQL, không commit/push.
3. Mở database/04_tao_tai_khoan.sql trong SSMS và chạy toàn bộ bằng F5 trên SQL Server đang dùng. Script chỉ tạo/cập nhật ba procedure; giữ nguyên bảng và dữ liệu. Cần có các script 02, 03 đã chạy trước đó.
4. Khởi động backend bằng npm.cmd start, frontend bằng npm.cmd run dev trong hai terminal riêng. Không cần cài thêm thư viện hoặc chạy lại seed.
5. Đăng nhập tài khoản quản trị đã có (ví dụ demo_quantri, dùng mật khẩu đã tạo trước đó). Mở Quản lý tài khoản → Tạo tài khoản.

## Nhập thông tin

Tất cả vai trò cần tên đăng nhập, họ tên, email và mật khẩu ban đầu nhập hai lần. Tên đăng nhập không dấu, không khoảng trắng; mật khẩu ít nhất 8 ký tự, tối đa 72 byte UTF-8. Số điện thoại tùy chọn.

- Quản trị viên / cán bộ: không cần hồ sơ giảng viên hoặc sinh viên.
- Giảng viên: thêm mã giảng viên, khoa đang hoạt động; học vị và chuyên môn tùy chọn.
- Sinh viên: thêm mã sinh viên, khoa đang hoạt động, lớp sinh hoạt và năm nhập học.

Tên đăng nhập, email và mã hồ sơ không được trùng. Nếu chưa có khoa hoạt động, dùng tài khoản cán bộ tạo khoa trước. Tài khoản mới được kích hoạt ngay; đăng xuất rồi dùng tên đăng nhập mới để kiểm thử. Không nhập QTV hoặc SINHVIEN vào ô tên đăng nhập: đây là mã vai trò.

## Phạm vi và kiểm thử

Chỉ QTV được xem danh sách và tạo tài khoản. Backend băm mật khẩu bằng bcrypt, không trả mật khẩu/hash trong danh sách. Frontend gửi dữ liệu → API xác thực quyền → kiểm tra hồ sơ → băm mật khẩu → procedure ghi NguoiDung. Không thêm bảng.

Đã chạy 19 bài kiểm tra backend, build frontend thành công, kiểm tra trang danh sách và form trên trình duyệt với SQL giả lập. SQL đã được kiểm tra cú pháp; chưa thực thi trên database của bạn.

Bản này gồm tạo, tìm kiếm, lọc vai trò và phân trang tài khoản. Sửa hồ sơ, khóa/mở tài khoản và quản trị đặt lại mật khẩu chưa có trong bản này. Người dùng vẫn tự đổi mật khẩu ở Tài khoản của tôi.
