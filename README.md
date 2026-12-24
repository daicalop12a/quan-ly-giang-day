# Quản lý giảng dạy

Website môn CSDL nâng cao. Frontend Next.js, API Express, SQL Server dùng Windows Authentication. Database hiện tại: `QuanLyGiangDay_V2`, 12 bảng.

## Chatbot Gemini

Đã bổ sung khung chat tra cứu theo vai trò, dùng Gemini function calling và các procedure đọc hiện có. Xem [HUONG_DAN_CHATBOT.md](HUONG_DAN_CHATBOT.md) để tự thêm API key vào backend/.env và bật CHATBOT_ENABLED. Không cần SQL mới hay thư viện mới. Chưa kiểm thử Gemini thật trước khi cấu hình key.

## Bản nghiệp vụ tiếp theo (script 06 và 07)

Đã bổ sung lịch học, đăng ký học, điểm danh, điểm và lịch sử sửa điểm, đánh giá giảng dạy, hoạt động, báo cáo, cập nhật/khóa tài khoản và hồ sơ. Xem [HUONG_DAN_NGHIEP_VU.md](HUONG_DAN_NGHIEP_VU.md) để áp dụng và kiểm thử. Chưa triển khai AI; chưa xác minh các procedure/trigger mới trên SQL Server thật.

## Đợt cập nhật: lớp học phần

Cán bộ tạo/sửa lớp, phân công giảng viên và đổi trạng thái; giảng viên xem lớp được giao. Xem [HUONG_DAN_LOP_HOC_PHAN.md](HUONG_DAN_LOP_HOC_PHAN.md) để chạy script 05 và kiểm thử.

## Đợt cập nhật: tạo tài khoản

QTV có thể xem, tìm kiếm và tạo tài khoản bốn vai trò. Xem [HUONG_DAN_TAO_TAI_KHOAN.md](HUONG_DAN_TAO_TAI_KHOAN.md).

## Đợt cập nhật: đăng nhập và phân quyền

Đã có đăng nhập bốn vai trò, cookie HttpOnly, bảo vệ API danh mục cho cán bộ, đăng xuất và đổi mật khẩu. Làm theo [HUONG_DAN_DANG_NHAP.md](HUONG_DAN_DANG_NHAP.md) để chạy procedure và tạo tài khoản thử trước khi dùng. Backend hiện quản lý phiên trong RAM; khởi động lại backend cần đăng nhập lại.

## Đợt cập nhật: danh mục

- Tổng quan lấy số lượng thật từ API.
- Khoa, phòng học, môn học, học kỳ: xem, thêm, sửa, tìm kiếm và phân trang 10 dòng.
- Khoa/phòng/môn: ngừng hoạt động và mở lại; không xóa dữ liệu.
- Kiểm tra trường bắt buộc, mã trùng, tỷ lệ điểm, số tín chỉ, sức chứa và ngày tháng.
- Giữ endpoint khoa và dữ liệu đã có. Không thêm bảng, không nạp dữ liệu giả.

Hồ sơ GV/SV, lớp học phần, lịch, đăng ký học, điểm danh, điểm, đánh giá và hoạt động chưa được triển khai trong đợt này. API hiện chỉ phục vụ phát triển local.

## Cài đặt

1. SQL Server: database 12 bảng đã tạo theo hướng dẫn trước.
2. Mở `database/02_danh_muc.sql` trong SSMS, chạy toàn bộ bằng F5. Script tạo/cập nhật 15 procedure, không thêm/xóa bảng hay sửa dữ liệu hiện có. Có thể chạy lại. Nếu SSMS báo lỗi thì sửa lỗi trước khi dùng tính năng mới.
3. Giữ các file cấu hình local hiện có; nếu chưa có, sao chép `.env.example` thành `.env` trong backend và `.env.local` trong frontend rồi điền server/driver thực tế.

Terminal backend:

```powershell
cd backend
npm.cmd ci
npm.cmd start
```

Terminal frontend:

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Mở http://localhost:3000. Backend mặc định http://localhost:5000. Nếu chỉ cập nhật mã và đã cài đủ thư viện thì không cần chạy lại `npm ci`.

## Cấu hình

Backend: `PORT`, `DB_SERVER`, `DB_NAME`, `DB_DRIVER`, tùy chọn `FRONTEND_URL` (mặc định http://localhost:3000). Giữ driver ODBC 17/18 đúng với máy. Không đưa `.env` hoặc mật khẩu lên Git.

Frontend: `NEXT_PUBLIC_API_URL`. Khởi động lại frontend sau khi thay file môi trường.

## Kiểm tra

```powershell
cd backend
npm.cmd test
```

Test dùng SQL giả lập để kiểm tra HTTP, validation và ánh xạ lỗi; không kết nối, không ghi database thật.

```powershell
cd frontend
npm.cmd run build
```

Kiểm thử trên database thật: thêm khoa → phòng → học kỳ → môn; thử mã trùng, sức chứa 0, tỷ lệ không đủ 1, ngày kết thúc trước ngày bắt đầu. Sửa tên và tải lại trang. Ngừng rồi mở lại danh mục. Môn chỉ được gán khoa đang hoạt động.

## Các file cần hiểu khi bảo vệ

| File | Vai trò |
|---|---|
| `backend/server.js` | Kết nối SQL rồi khởi động API |
| `backend/db.js` | Pool kết nối Windows Authentication, giữ từ dự án cũ |
| `backend/catalogs.js` | Quy định trường dữ liệu và kiểm tra đầu vào |
| `backend/app.js` | API gọi procedure bằng tham số, xử lý lỗi |
| `database/02_danh_muc.sql` | Procedure cho từng danh mục |
| `frontend/app/components/catalog-page.tsx` | Form, bảng, tìm kiếm, phân trang |
| `frontend/app/lib/catalogs.ts` | Hàm gọi API và kiểu dữ liệu |
| `frontend/app/components/navigation.tsx` | Menu điều hướng |

Lịch học kỳ dùng giờ địa phương của trường: nhập `datetime-local`, truyền chuỗi ISO không múi giờ, SQL lưu DATETIME2 và trả chuỗi cùng giờ. Tránh đổi sang JavaScript Date khi gửi lên để không tự lệch giờ.

SQL là nơi giữ ràng buộc cuối cùng; frontend/backend kiểm tra thêm để báo lỗi sớm. Cấu hình danh mục được giới hạn trong mã, không nhận tên bảng hay procedure từ người dùng.
