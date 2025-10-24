# Mobile Authentication Guide

## Tổng quan

Mobile app đã được tích hợp với hệ thống authentication của backend, sử dụng cùng API endpoints như frontend web.

## Cấu trúc Authentication

### 1. API Service (`app/services/api/authApi.ts`)
- `AuthApi` class chứa tất cả methods để giao tiếp với backend
- Hỗ trợ: login, register, refresh token, logout, change password, get profile

### 2. Authentication Store (`app/models/AuthenticationStore.ts`)
- MobX-State-Tree store quản lý authentication state
- Chứa: user info, token, loading states, error handling
- Actions: login, register, logout, refresh token, change password

### 3. Screens
- `LoginScreen`: Màn hình đăng nhập với username/password
- `DashboardScreen`: Màn hình chính sau khi đăng nhập

### 4. Navigation
- Tự động redirect dựa trên authentication status
- Protected routes được bảo vệ bởi authentication check

## Cách sử dụng

### 1. Cấu hình API URL
Sửa file `app/config/config.dev.ts`:
```typescript
export default {
  API_URL: "http://your-backend-url:8000", // Thay đổi URL backend
}
```

### 2. Login Flow
```typescript
const { authenticationStore } = useStores()

// Login
const result = await authenticationStore.login(api.auth)
if (result.success) {
  // Đăng nhập thành công, tự động redirect đến Dashboard
}
```

### 3. Logout Flow
```typescript
const { authenticationStore } = useStores()

// Logout
await authenticationStore.logout(api.auth)
// Tự động redirect đến Login screen
```

### 4. Kiểm tra Authentication Status
```typescript
const { authenticationStore } = useStores()

// Kiểm tra đã đăng nhập chưa
if (authenticationStore.isAuthenticated) {
  // User đã đăng nhập
}

// Lấy thông tin user
const user = authenticationStore.user
console.log(user.username, user.email, user.roles)
```

## API Endpoints

Mobile app sử dụng các endpoints sau:

- `POST /api/auth/login` - Đăng nhập
- `POST /api/auth/register` - Đăng ký
- `POST /api/auth/refresh` - Refresh token
- `POST /api/auth/logout` - Đăng xuất
- `PUT /api/auth/change-password` - Đổi mật khẩu
- `GET /api/users/me` - Lấy thông tin user

## Request/Response Format

### Login Request
```json
{
  "username": "admin",
  "password": "admin123",
  "tenant_code": "default"
}
```

### Login Response
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "token_type": "bearer",
  "user": {
    "id": 1,
    "username": "admin",
    "email": "admin@example.com",
    "full_name": "Administrator",
    "roles": ["admin"],
    "permissions": ["user.view", "user.create"],
    "tenant_id": 1
  }
}
```

## Error Handling

Store tự động xử lý các lỗi:
- Network errors
- Authentication failures
- Token expiration
- Validation errors

## Security Features

- Token được lưu trong store (có thể persist với AsyncStorage)
- Auto refresh token khi cần
- Automatic logout khi token hết hạn
- Protected routes

## Development

### Chạy app
```bash
cd mobile
npm install
npm run start
```

### Build cho production
```bash
npm run build:ios:prod
npm run build:android:prod
```

## Troubleshooting

1. **Lỗi kết nối API**: Kiểm tra API_URL trong config
2. **Login thất bại**: Kiểm tra credentials và backend status
3. **Token issues**: Kiểm tra refresh token logic
4. **Navigation issues**: Kiểm tra authentication state

## Notes

- Mobile app sử dụng cùng backend API với frontend web
- Authentication flow tương tự như frontend
- Hỗ trợ đầy đủ các tính năng: login, logout, refresh token, permissions
