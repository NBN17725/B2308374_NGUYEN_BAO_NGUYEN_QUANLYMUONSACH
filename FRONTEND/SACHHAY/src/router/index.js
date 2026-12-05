import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/auth.store";
import Swal from 'sweetalert2'; 
import BookDetailView from '@/components/BookDetailView.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    // 1. TRANG KHÁCH (Login/Register)
    { 
      path: "/login", 
      name: "login", 
      component: () => import("@/components/LoginView.vue"), 
      meta: { guestOnly: true } 
    },
    { 
      path: "/register", 
      name: "register", 
      component: () => import("@/components/Register.vue"), 
      meta: { guestOnly: true } 
    },

    // 2. TRANG ADMIN (Nhân viên)
    {
      path: "/admin",
      name: "admin", 
      redirect: { name: "admin-books" }, 
      component: () => import("@/layouts/AdminLayout.vue"),
      meta: { requiresAuth: true, requiresStaff: true }, 
      children: [
        { 
          path: "QLSach",     
          name: "admin-books", 
          component: () => import("@/components/AdminBooks.vue"), 
          meta: { requiresStaff: true }
        },
        { 
          path: "QLDocGia",   
          name: "admin-readers", 
          component: () => import("@/components/AdminReaders.vue"),
          meta: { requiresStaff: true } 
        },
        { 
          path: "QLNhanVien", 
          name: "admin-employees", 
          component: () => import("@/components/AdminNV.vue"),
          meta: { requiresStaff: true }
        },
        { 
          path: "QLMuonTra", 
          name: "admin-loans",   
          component: () => import("@/components/AdminLoans.vue"),
          meta: { requiresStaff: true }
        },
        { 
          path: "QLNXB", 
          name: "admin-publishers",   
          component: () => import("@/components/AdminPublishers.vue"),
          meta: { requiresStaff: true }
        },
        {
          path: "ThongKe",
          name: "admin-statistics",
          component: () => import("@/components/DashboardView.vue"),
          meta: { requiresStaff: true }
        },
        {
          path: "HoSo",
          name: "admin-profile",
          component: () => import("@/components/AdminProfile.vue"),
          meta: { requiresStaff: true }
        },
      ],
    },

    // 3. TRANG ĐỌC GIẢ (User)
    {
      path: "/", 
      component: () => import("@/layouts/userLayout.vue"),
      children: [
        { 
          path: "", 
          name: "home", 
          component: () => import("@/components/Home.vue") 
        },
        { 
          path: "cart", 
          name: "cart", 
          component: () => import("@/components/Cart.vue"), 
          meta: { requiresAuth: true }
        },
        { 
          path: "profile", 
          name: "profile", 
          component: () => import("@/components/profile.vue"), 
          meta: { requiresAuth: true }
        },
        { 
          path: "history", 
          name: "history", 
          component: () => import("@/components/history.vue"),
          meta: { requiresAuth: true }
        },
        // 👈 Đưa BookDetail vào đây để chung layout với trang chủ, giỏ hàng, lịch sử
        {
          path: 'books/:id',
          name: 'BookDetail',
          component: BookDetailView
        }
      ],
    },
    
    // 4. CÁC TRANG LỖI (Phải luôn đặt ở cuối cùng)
    { 
        path: "/:pathMatch(.*)*", 
        redirect: { name: "home" } 
    }
  ],
});

// --- Middleware kiểm tra đăng nhập ---
router.beforeEach(async (to, from, next) => {
  const auth = useAuthStore();

  // Nếu đang vào trang chỉ dành cho khách (login/register) thì bỏ qua check token rườm rà
  if (to.meta.guestOnly) {
    if (auth.user) {
      const role = auth.user.role;
      if (role === 'admin' || role === 'staff') {
          return next({ name: 'admin-books' });
      }
      return next({ name: "home" });
    }
    return next();
  }

  // Các trang khác nếu có token mà chưa có state user thì fetch thông tin
  if (!auth.user && localStorage.getItem('token')) {
      try {
        await auth.fetchMe();
      } catch (e) {
        auth.logout(); 
        if (to.meta.requiresAuth || to.meta.requiresStaff) {
            return next({ name: 'login', query: { redirect: to.fullPath } });
        }
      }
  }

  // Kiểm tra quyền yêu cầu đăng nhập
  if ((to.meta.requiresAuth || to.meta.requiresStaff) && !auth.user) {
      return next({ name: "login", query: { redirect: to.fullPath } });
  }

  // Kiểm tra quyền Staff/Admin
  if (to.meta.requiresStaff) {
      const role = auth.user?.role;
      if (role !== 'admin' && role !== 'staff') {
          Swal.fire({
              icon: 'error',
              title: 'Bạn không có quyền truy cập trang quản trị!',
              timer: 1500,
              showConfirmButton: false
          });  
          return next({ name: "home" }); 
      }
  }

  next();
});

export default router;