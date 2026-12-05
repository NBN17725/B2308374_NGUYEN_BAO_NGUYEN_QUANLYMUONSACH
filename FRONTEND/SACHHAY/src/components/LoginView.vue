<template>
  <div class="min-h-screen w-full bg-gradient-to-br from-blue-600 via-indigo-600 to-blue-800 flex items-center justify-center p-4">
    <div class="w-full max-w-[440px] bg-white rounded-3xl shadow-2xl p-8 md:p-10 transition-all">
      <transition name="fade-slide" mode="out-in">
        
        <div v-if="!isRegister" key="login">
          <div class="w-16 h-16 mx-auto mb-5 rounded-full bg-blue-50 shadow-inner flex items-center justify-center">
            <i data-feather="book-open" class="w-7 h-7 text-blue-600"></i>
          </div>
          <div class="text-center mb-7">
            <h2 class="text-3xl font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              MỪNG BẠN QUAY LẠI
            </h2>
            <p class="text-gray-500 text-sm mt-1.5">Đăng nhập vào hệ thống Tủ Sách Số</p>
          </div>

          <form @submit.prevent="handleLogin" class="space-y-4">
            <div>
              <label class="block text-xs font-bold text-gray-700 mb-1.5">Mã đọc giả / mã nhân viên hoặc Email</label>
              <div class="relative">
                <span class="absolute left-3.5 top-3 text-gray-400">
                  <i data-feather="user" class="w-4 h-4"></i>
                </span>
                <input 
                  v-model="loginForm.code" 
                  type="text" 
                  required
                  placeholder="Nhập DG..., NV... hoặc email..."
                  class="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold text-gray-700 mb-1.5">Mật khẩu</label>
              <div class="relative">
                <span class="absolute left-3.5 top-3 text-gray-400">
                  <i data-feather="lock" class="w-4 h-4"></i>
                </span>
                <input 
                  v-model="loginForm.password" 
                  type="password" 
                  required
                  placeholder="••••••••"
                  class="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                />
              </div>
            </div>

            <button 
              type="submit" 
              class="w-full py-3 mt-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 text-white font-bold rounded-xl shadow-lg shadow-blue-600/30 transition-all active:scale-[0.98] text-sm cursor-pointer"
            >
              Sign In
            </button>
          </form>

          <div class="mt-7 pt-5 border-t border-gray-100 text-center">
            <p class="text-xs text-gray-600">
              Bạn chưa có tài khoản? 
              <button type="button" @click="switchMode(true)" class="font-bold text-blue-600 hover:underline ml-1 cursor-pointer">
                Đăng ký đọc giả
              </button>
            </p>
          </div>
        </div>

        <!-- FORM ĐĂNG KÝ ĐỌC GIẢ (ĐÃ BỎ CHỌN PHÂN KHU) -->
        <div v-else key="register">
          <div class="w-16 h-16 mx-auto mb-5 rounded-full bg-blue-50 shadow-inner flex items-center justify-center">
            <i data-feather="user-plus" class="w-7 h-7 text-blue-600"></i>
          </div>

          <div class="text-center mb-6">
            <h2 class="text-2xl font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Đăng Ký Đọc Giả
            </h2>
            <p class="text-gray-500 text-sm mt-1">Tạo tài khoản mới để mượn sách trực tuyến</p>
          </div>

          <form @submit.prevent="handleRegister" class="space-y-3">
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block text-xs font-bold text-gray-700 mb-1">Họ lót</label>
                <input 
                  v-model="registerForm.HoLot" 
                  type="text" 
                  required
                  placeholder="VD: Nguyễn Văn"
                  class="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                />
              </div>
              <div>
                <label class="block text-xs font-bold text-gray-700 mb-1">Tên</label>
                <input 
                  v-model="registerForm.Ten" 
                  type="text" 
                  required
                  placeholder="VD: An"
                  class="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold text-gray-700 mb-1">Email</label>
              <div class="relative">
                <span class="absolute left-3.5 top-2.5 text-gray-400">
                  <i data-feather="mail" class="w-4 h-4"></i>
                </span>
                <input 
                  v-model="registerForm.email" 
                  type="email" 
                  required
                  placeholder="example@gmail.com"
                  class="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold text-gray-700 mb-1">Số điện thoại</label>
              <div class="relative">
                <span class="absolute left-3.5 top-2.5 text-gray-400">
                  <i data-feather="phone" class="w-4 h-4"></i>
                </span>
                <input 
                  v-model="registerForm.DienThoai" 
                  type="text" 
                  placeholder="VD: 0912345678"
                  class="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold text-gray-700 mb-1">Địa chỉ</label>
              <input
                v-model.trim="registerForm.DiaChi"
                type="text"
                required
                placeholder="Nhập địa chỉ"
                class="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
              />
            </div>

            <div>
              <label class="block text-xs font-bold text-gray-700 mb-1">Giới tính</label>
              <select
                v-model="registerForm.Phai"
                required
                class="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
              >
                <option value="" disabled>Chọn giới tính</option>
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
                <option value="Khác">Khác</option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold text-gray-700 mb-1">Mật khẩu</label>
              <div class="relative">
                <span class="absolute left-3.5 top-2.5 text-gray-400">
                  <i data-feather="lock" class="w-4 h-4"></i>
                </span>
                <input 
                  v-model="registerForm.Password" 
                  type="password" 
                  required
                  placeholder="••••••••"
                  class="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                />
              </div>
            </div>

            <button 
              type="submit" 
              class="w-full py-3 mt-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 text-white font-bold rounded-xl shadow-lg shadow-blue-600/30 transition-all active:scale-[0.98] text-sm cursor-pointer"
            >
              Đăng Ký Ngay
            </button>
          </form>

          <div class="mt-5 pt-3 border-t border-gray-100 text-center">
            <p class="text-xs text-gray-600">
              Bạn đã có tài khoản? 
              <button type="button" @click="switchMode(false)" class="font-bold text-blue-600 hover:underline ml-1 cursor-pointer">
                Đăng nhập
              </button>
            </p>
          </div>
        </div>

      </transition>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue';
import { useRoute } from 'vue-router';
import http from '@/api/http';
import Swal from 'sweetalert2';

const route = useRoute();
const isRegister = ref(false);
const loginForm = ref({ code: '', password: '' });

const registerForm = ref({ 
  HoLot: '', 
  Ten: '', 
  email: '', 
  DienThoai: '',
  DiaChi: '',
  Phai: '',
  Password: '' 
});

const updateIcons = () => {
  nextTick(() => {
    if (window.feather) window.feather.replace();
  });
};

const switchMode = (val) => {
  isRegister.value = val;
  setTimeout(() => updateIcons(), 260);
};

const saveAuthAndRedirect = async (data, titleText) => {
  localStorage.clear();

  localStorage.setItem('token', data.token);
  localStorage.setItem('user', JSON.stringify(data.user));

  await Swal.fire({
    icon: 'success',
    title: titleText,
    timer: 1000,
    showConfirmButton: false
  });

  const userRole = data.user.role;
  if (userRole === 'admin' || userRole === 'staff') {
    window.location.href = '/admin/QLSach';
  } else {
    window.location.href = '/';
  }
};

const handleLogin = async () => {
  try {
    const inputVal = loginForm.value.code.trim();
    const payload = { password: loginForm.value.password };
    
    if (inputVal.includes("@")) {
      payload.email = inputVal;
    } else {
      payload.code = inputVal;
    }

    const res = await http.post('/auth/login', payload);
    
    if (res.data.token) localStorage.setItem('token', res.data.token);
    if (res.data.user) localStorage.setItem('user', JSON.stringify(res.data.user));

    await saveAuthAndRedirect(res.data, 'Đăng nhập thành công!');
  } catch (error) {
    Swal.fire({
      icon: 'error',
      title: 'Lỗi đăng nhập',
      text: error.response?.data?.message || 'Sai tài khoản hoặc mật khẩu!'
    });
  }
};

const handleRegister = async () => {
  try {
    const res = await http.post('/auth/register', {
      HoLot: registerForm.value.HoLot,
      Ten: registerForm.value.Ten,
      email: registerForm.value.email,
      DienThoai: registerForm.value.DienThoai,
      DiaChi: registerForm.value.DiaChi,
      Phai: registerForm.value.Phai,
      phuKhu: "01", // Cố định ngầm phân khu mặc định là "01" bên dưới CSDL
      Password: registerForm.value.Password
    });

    const readerCode = res.data?.readerCode || res.data?.user?._id;
    if (!readerCode) {
      throw new Error('Đăng ký thành công nhưng không nhận được mã đọc giả');
    }

    await Swal.fire({
      icon: 'success',
      title: 'Đăng ký thành công!',
      text: `Mã đọc giả của bạn: ${readerCode}. Hãy dùng mã này và mật khẩu vừa tạo để đăng nhập.`,
      confirmButtonText: 'Đăng nhập ngay'
    });

    loginForm.value = { code: String(readerCode), password: '' };
    switchMode(false);
  } catch (error) {
    Swal.fire({
      icon: 'error',
      title: 'Lỗi đăng ký',
      text: error.response?.data?.message || 'Không thể đăng ký tài khoản!'
    });
  }
};

onMounted(() => {
  if (typeof route.query.code === 'string') {
    loginForm.value.code = route.query.code;
  }
  updateIcons();
});
</script>