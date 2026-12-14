# Thành Trung+

Website thư viện video riêng, giao diện tối, khóa bằng một mật khẩu chung, tải video tối đa 2GB/tệp và phát trực tuyến có hỗ trợ HTTP byte-range.

## Chạy thử trên máy tính

Cần Node.js 18 trở lên.

```bash
npm install
```

Thiết lập biến môi trường trước khi chạy:

- `SITE_PASSWORD`: mật khẩu chung để mở thư viện.
- `SESSION_SECRET`: chuỗi bí mật dài, ngẫu nhiên để ký phiên đăng nhập.
- `PORT` (tùy chọn, mặc định 3000).

Ví dụ trên macOS/Linux:

```bash
export SITE_PASSWORD='thay-bang-mat-khau-rieng'
export SESSION_SECRET='thay-bang-chuoi-ngau-nhien-dai'
npm start
```

Mở `http://localhost:3000`.

## Đưa lên Internet

Đây là ứng dụng Node.js có lưu video trên ổ đĩa máy chủ. Khi triển khai, chọn máy chủ có:
- Ổ đĩa bền vững đủ lớn (video tải lên được lưu trong `data/videos`).
- Giới hạn request/body và reverse proxy cho phép tải tệp ít nhất 2GB.
- Băng thông đủ cho người xem video.
- HTTPS bắt buộc trong môi trường production.
- Sao lưu thư mục `data`.

Đặt `SITE_PASSWORD`, `SESSION_SECRET`, `NODE_ENV=production` trong phần biến môi trường của nhà cung cấp hosting. Không đưa mật khẩu hoặc SESSION_SECRET vào mã nguồn công khai.

## Giới hạn và bảo mật

- Mật khẩu chung bảo vệ giao diện, danh sách, tải lên và luồng phát; ai biết mật khẩu đều có thể xem/xóa video. Chỉ chia sẻ với người bạn tin tưởng.
- Cần thay `MemoryStore` mặc định của express-session bằng session store bền vững trước khi chạy nhiều máy chủ hoặc triển khai quy mô lớn.
- Ứng dụng mẫu không có upload tiếp tục (resumable). Nếu mạng đứt giữa chừng, cần tải lại từ đầu.
- Tệp được lưu trên ổ đĩa máy chủ; không tự động có CDN hay chuyển mã video. Dùng MP4/H.264 để tương thích trình duyệt tốt hơn.
- Hãy giới hạn quyền truy cập máy chủ, bật HTTPS, cập nhật dependencies và sao lưu thường xuyên.
