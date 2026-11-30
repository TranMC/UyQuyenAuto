# Tao Giay Uy Quyen

Ứng dụng desktop (Rust + Tauri v2 + React) hỗ trợ tạo hàng loạt Giấy Ủy Quyền định dạng `.docx` từ file Excel hoặc nhập trực tiếp trên bảng tính. Toàn bộ dữ liệu được xử lý cục bộ trên máy, không gửi ra bên ngoài và không lưu sẵn bất kỳ thông tin cá nhân nào trong ứng dụng.

## Tính năng chính

- Nhập danh sách Bên Ủy Quyền từ file `.xlsx`, `.xls`, `.csv` hoặc tải file Excel mẫu chuẩn.
- Chỉnh sửa trực tuyến theo dạng bảng tính (hỗ trợ dán nhiều dòng từ Excel bằng `Ctrl+V`, phím `Enter` để xuống dòng, tìm kiếm, nhân bản và lưu ngược ra Excel).
- Tự động chuẩn hóa định dạng ngày sang `DD/MM/YYYY` và xác minh dữ liệu 2 mức (lỗi định dạng ngày/trường bắt buộc và cảnh báo mềm khi CCCD chưa đủ 12 số hoặc trùng lặp).
- Xuất 1 file Word (`.docx`) gộp có ngắt trang A4 chuẩn hoặc xuất gói `.zip` tách riêng từng cá nhân.
- Quản lý Profile thông tin chung: lưu trực tiếp ra file `profiles.json` nằm cạnh ứng dụng, hỗ trợ chuyển đổi nhanh, tự giữ Profile đang chọn sau khi tắt mở lại, và Import/Export file `.json`.
- Hỗ trợ giao diện Sáng/Tối (Light/Dark mode) và hiển thị tương thích màn hình nhỏ.

## Cách sử dụng

1. Chạy file `uy-quyen-app.exe` (không hiện cửa sổ dòng lệnh).
2. Bấm **Thông tin chung** để điền ngày lập, thông tin Bên Được Ủy Quyền, địa chỉ công trình, tên công ty đối tác và bấm **Lưu mới** để tạo Profile (hoặc bấm **Import** để nạp file `.json` có sẵn).
3. Tải file Excel mẫu, điền danh sách Bên Ủy Quyền rồi kéo thả vào ứng dụng — hoặc bấm **Thêm dòng** để nhập trực tiếp.
4. Kiểm tra nhanh bằng nút xem trước bản in A4, sau đó chọn **Xuất 1 file Word** hoặc **Xuất tách .ZIP**.

### Vị trí lưu Profile

Khi lưu hoặc import Profile trong bản Desktop, ứng dụng sẽ tự động tạo và cập nhật file `profiles.json` ngay trong cùng thư mục chứa `uy-quyen-app.exe`. Bạn có thể copy kèm file `profiles.json` khi chuyển sang máy khác. Với bản Web trên GitHub Pages, Profile được lưu cục bộ trong `localStorage` của trình duyệt và có thể sao lưu qua chức năng Import/Export `.json`.

## Xuất bản bản Web lên GitHub Pages

Repository đã cấu hình sẵn workflow tại `.github/workflows/deploy-pages.yml` để tự động chạy test, build và xuất bản thư mục `uy-quyen-app/dist` mỗi khi push lên nhánh `main`.

1. Trên GitHub, mở repository và vào **Settings** -> **Pages**.
2. Tại mục **Build and deployment** -> **Source**, chọn **GitHub Actions**.
3. Push thay đổi lên nhánh `main` (hoặc chạy thủ công workflow trong tab **Actions**). Trang web sẽ hoạt động tại `https://tranmc.github.io/UyQuyenAuto/`.

## Phát triển và đóng gói từ mã nguồn

Yêu cầu: Node.js 20+ và Rust toolchain (`rustc`, `cargo`).

```powershell
# Cài đặt thư viện
npm install

# Chạy kiểm thử đơn vị
npm test

# Chạy giao diện web local
npm run dev

# Build giao diện và đóng gói file thực thi Windows (.exe)
npm run build
cargo build --release --manifest-path src-tauri/Cargo.toml
```

File thực thi sau khi build nằm tại: `src-tauri/target/release/uy-quyen-app.exe`.
