import axios from "axios";
import router from "@/router";
import Swal from "sweetalert2"; // 👈 Đảm bảo đã import SweetAlert2

const http = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Gắn token tự động
http.interceptors.request.use((config) => {
  let token = localStorage.getItem("token");
  if (!token) {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        token = user.token || user.accessToken;
      } catch (e) {}
    }
  }
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 🔒 XỬ LÝ LỖI PHẢN HỒI TỪ SERVER
http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const status = error.response.status;
      const method = error.config?.method?.toLowerCase(); // Kiểm tra phương thức gọi API (get, post, delete...)
      
      // 1. Lỗi 401: Hết hạn token / Sai xác thực -> Bắt buộc đăng nhập lại
      if (status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        
        if (router.currentRoute.value.path !== "/login") {
          router.push("/login");
        }
      }
      
      // 2. Lỗi 403: Không có quyền truy cập
      if (status === 403) {
        // Phân biệt nếu hành động là DELETE thì báo quyền xóa, ngược lại báo quyền vào trang
        if (method === 'delete') {
          Swal.fire({
            icon: 'warning',
            title: 'Truy cập bị từ chối',
            text: 'Chỉ Quản Trị Viên mới có quyền xóa tài khoản!',
            confirmButtonColor: '#3085d6'
          });
        }
      }
    }
    return Promise.reject(error);
  }
);

export default http;