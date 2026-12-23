# Cập nhật đăng nhập và phân quyền

## Những gì đã có

- Đăng nhập bằng tên và mật khẩu, kiểm tra bcrypt.
- JWT lưu cookie HttpOnly, SameSite=Strict; cookie Secure khi NODE_ENV=production.
- API `/api/v1/auth/login`, `/me`, `/logout`, `PUT /doi-mat-khau`.
- Đọc trạng thái/quyền hiện tại từ SQL ở mỗi yêu cầu đã đăng nhập.
- Phiên bị thu hồi khi đăng xuất; đổi mật khẩu kết thúc mọi phiên của người đó.
- Cả `/api/<danh-mục>` và `/api/v1/<danh-mục>` đều chỉ cho CANBO.
- Trang đăng nhập, menu theo vai trò, tổng quan riêng, tài khoản cá nhân và đổi mật khẩu.
- Form danh mục giữ lại; chức năng chưa làm được ghi rõ, không có nút giả.

## Áp dụng và chạy

1. Dừng backend/frontend bằng Ctrl+C trước khi áp dụng source.
2. Chạy `AP_DUNG_DANG_NHAP.ps1 -TargetPath <thư mục gốc repo>`. Công cụ kiểm tra hash để tránh ghi đè file đã sửa thêm, sao lưu file cũ vào thư mục tạm, rồi copy các file cập nhật. Không đụng `.env`, không chạy SQL, không commit/push.
3. SSMS: mở `database/03_xac_thuc.sql`, nhấn F5 trên `QuanLyGiangDay_V2`. Script tạo/cập nhật bốn procedure, không thêm/xóa bảng và không tự tạo tài khoản.
4. Backend `.env` cần các cấu hình SQL đang dùng, `JWT_SECRET` ít nhất 32 byte, `JWT_EXPIRES_IN=2h`, `FRONTEND_URL=http://localhost:3000`, `NODE_ENV=development`. Nếu cần tạo secret: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Không chia sẻ secret hoặc đưa `.env` lên Git.
5. Trong terminal backend: `npm.cmd ci` nếu chưa cài các thư viện ở package.json. Nếu đã cài đủ từ bước trước, bỏ qua.
6. Trong terminal backend, chạy **một lần** `npm.cmd run seed:demo`. Lệnh tạo khoa DEMO nếu cần và bốn tài khoản, mật khẩu ngẫu nhiên băm bcrypt trước khi lưu. Mật khẩu hiện trên terminal để bạn lưu lại, không được ghi vào source. Có thể chạy khi backend đang dừng.
7. Chạy backend bằng `npm.cmd start`.
8. Terminal frontend: `npm.cmd run dev`. Mở http://localhost:3000. Nếu thiếu thư viện thì `npm.cmd ci` trước. Giữ cấu hình frontend dùng `http://localhost:5000`; không đổi thành `127.0.0.1` vì hai host khác nhau ảnh hưởng cookie SameSite.

### Bốn tài khoản thử

| Tên đăng nhập | Vai trò | Chức năng trong đợt này |
|---|---|---|
| demo_quantri | Quản trị viên | Tổng quan, thông tin tài khoản, đổi mật khẩu, đăng xuất |
| demo_canbo | Cán bộ | Các chức năng chung và bốn danh mục |
| demo_giangvien | Giảng viên | Các chức năng chung, danh sách nghiệp vụ sẽ làm tiếp |
| demo_sinhvien | Sinh viên | Các chức năng chung, danh sách nghiệp vụ sẽ làm tiếp |

Mặc định seed bỏ qua tên đã tồn tại, không ghi đè mật khẩu/hồ sơ. Nếu mất mật khẩu của **tài khoản demo**, chạy `npm.cmd run seed:demo -- --reset` để tạo mật khẩu mới cho bốn tài khoản demo đúng vai trò. Lệnh này không mở khóa tài khoản và không đổi hồ sơ; các phiên đang dùng mật khẩu cũ bị từ chối ở yêu cầu kế tiếp. Không dùng công cụ demo cho production.

## Kiểm thử thủ công

1. Chưa đăng nhập: mở `/danh-muc/khoa` phải chuyển về đăng nhập.
2. Nhập sai mật khẩu: báo lỗi chung, không cấp phiên.
3. Đăng nhập demo_canbo: thấy bốn danh mục; thử thêm/sửa dữ liệu như trước. Tải lại trang vẫn nhận ra tài khoản.
4. Đăng xuất: quay về đăng nhập. Dùng Back không được lấy dữ liệu danh mục mới.
5. Đăng nhập giảng viên/sinh viên/quản trị: menu không có danh mục. Nhập thẳng `/danh-muc/khoa` phải báo không đủ quyền.
6. Mở `/ca-nhan`, đổi mật khẩu, đăng nhập lại bằng mật khẩu mới. Mật khẩu cũ không còn dùng được.
7. Đăng nhập sai nhiều lần để kiểm tra giới hạn 10 lần/15 phút theo IP. Giới hạn đang lưu RAM, khởi động lại BE cũng đặt lại hạn mức.

## Kết quả kiểm tra tự động

- `npm.cmd test` trong backend: 13 bài, gồm bốn vai trò, phiên hết hạn, cookie sai, khóa tài khoản, đổi vai trò, đăng xuất, đổi mật khẩu, nguồn yêu cầu sai, hạn mức và hồi quy danh mục.
- `npm.cmd run build` trong frontend: build thành công.
- SQL đã được phân tích bằng ScriptDom của SQL Server, không có lỗi cú pháp. Chưa chạy các procedure mới trên database thật của người dùng.
- Kiểm tra giao diện thực tế qua trình duyệt với SQL giả lập: đăng nhập, giữ phiên sau reload, đăng xuất, menu sinh viên và trang từ chối truy cập.

## Giới hạn và việc tiếp theo

Phiên đăng nhập được quản lý trong RAM của một tiến trình backend. **Khởi động lại backend sẽ yêu cầu đăng nhập lại**, dù cookie còn thời hạn; tải lại trình duyệt thì vẫn giữ phiên. Đây là triển khai local, chưa dùng nhiều instance.

Phân quyền trong đợt này được thực thi ở API, kết nối SQL Windows Authentication giữ từ dự án hiện tại. Bốn SQL login/pool theo vai trò và Row-Level Security trong đặc tả chưa triển khai; không coi lớp bảo vệ SQL đó đã hoàn tất.

Quản lý tài khoản đầy đủ (thêm/sửa/gán quyền/khóa), sửa hồ sơ, lớp học, lịch, đăng ký, điểm danh, điểm, hoạt động và chatbot là các giai đoạn sau.

## Đọc code để bảo vệ

| File | Giải thích |
|---|---|
| backend/auth.js | Đăng nhập, xác minh token/phiên, kiểm tra quyền, đăng xuất và đổi mật khẩu |
| backend/app.js | Gắn cookie/CORS, bảo vệ mọi API danh mục |
| database/03_xac_thuc.sql | Đọc tài khoản, đổi hash mật khẩu, tạo tài khoản thử |
| backend/scripts/seed-demo.js | Sinh mật khẩu ngẫu nhiên và gọi procedure tạo demo |
| frontend/app/components/auth-provider.tsx | Trạng thái người dùng; kiểm tra lại sau refresh/focus; đồng bộ tab |
| frontend/app/components/app-shell.tsx | Điều hướng khi chưa đăng nhập, chặn màn hình sai vai trò |
| frontend/app/lib/http.ts | Gửi cookie và header ứng dụng khi gọi API |
| frontend/app/dang-nhap/page.tsx | Form đăng nhập |
| frontend/app/ca-nhan/page.tsx | Thông tin tài khoản và form đổi mật khẩu |

JWT không chứa mật khẩu và không phải dữ liệu mã hóa. Trình duyệt tự gửi cookie; JavaScript không đọc token. Ẩn menu chỉ phục vụ giao diện, API vẫn kiểm tra quyền độc lập trước khi gọi SQL.
