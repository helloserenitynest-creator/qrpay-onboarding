# QR Pay · MP1 Onboarding merchant (prototype)

Prototype bấm được cho luồng MP1 Onboarding merchant trên mobile (10 màn: đăng nhập → nộp hồ sơ).

- HTML, CSS, JS thuần, không có build step, không có backend.
- Không gửi dữ liệu đi đâu. Tệp chỉ được kiểm tra tên, định dạng (.png, .jpeg, .pdf) và dung lượng (≤ 5 MB); nội dung tệp không được đọc hay lưu.
- OCR là giả lập, trả về dữ liệu mẫu. Mọi số CCCD, MST, tài khoản, email đều là dữ liệu giả.
- Bản nháp tự lưu bằng `localStorage` trên trình duyệt; nút "Làm lại từ đầu" xoá nháp.

## Chạy thử

Mở `index.html` trực tiếp, hoặc:

```bash
python3 -m http.server 8000
```

## Cấu trúc

- `index.html`: khung trang
- `assets/app.css`: giao diện theo token NIVC Portal
- `assets/app.js`: màn hình, validation, điều hướng, lưu nháp
