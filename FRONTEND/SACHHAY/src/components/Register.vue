<template>
  <div class="min-h-screen gradient-bg flex items-center justify-center py-10 px-4">
    <div class="max-w-xl w-full bg-white rounded-2xl shadow-2xl overflow-hidden transform transition-all duration-300 hover:scale-[1.01]">
      <div class="p-8">
        <div class="flex justify-center mb-6">
          <div class="w-16 h-16 rounded-full bg-gradient-to-br from-cyan-100 to-blue-100 flex items-center justify-center shadow-md">
            <i data-feather="book-open" class="text-cyan-600 w-8 h-8"></i>
          </div>
        </div>

        <h1 class="text-3xl font-bold text-center text-gray-800 mb-2 bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent">
          Đăng Ký Đọc Giả
        </h1>
        <p class="text-gray-500 text-center mb-8 tracking-wide">Tạo thẻ thư viện để mượn sách ngay</p>

        <form class="space-y-4" @submit.prevent="submit">
          
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Họ lót</label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <i data-feather="user" class="text-gray-400 w-4 h-4"></i>
                </div>
                <input v-model.trim="form.HoLot"
                       class="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                       placeholder="VD: Nguyễn Văn" required />
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Tên</label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <i data-feather="user" class="text-gray-400 w-4 h-4"></i>
                </div>
                <input v-model.trim="form.Ten"
                       class="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                       placeholder="VD: An" required />
              </div>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <div class="relative">
              <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <i data-feather="mail" class="text-gray-400 w-4 h-4"></i>
              </div>
              <input v-model.trim="form.email" type="email"
                     class="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                     placeholder="example@gmail.com" required />
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Số điện thoại</label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <i data-feather="phone" class="text-gray-400 w-4 h-4"></i>
                </div>
                <input v-model.trim="form.dienThoai"
                       class="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                       placeholder="09xx..." required />
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Địa chỉ</label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <i data-feather="map-pin" class="text-gray-400 w-4 h-4"></i>
                </div>
                <input v-model.trim="form.diaChi"
                       class="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                       placeholder="Cần Thơ..." required />
              </div>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Giới tính</label>
            <select v-model="form.Phai"
                    class="block w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                    required>
              <option value="" disabled>Chọn giới tính</option>
              <option value="Nam">Nam</option>
              <option value="Nữ">Nữ</option>
              <option value="Khác">Khác</option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Mật khẩu</label>
            <div class="relative">
              <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <i data-feather="lock" class="text-gray-400 w-4 h-4"></i>
              </div>
              <input type="password" v-model="form.password"
                     class="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                     placeholder="••••••••" required />
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Nhập lại mật khẩu</label>
            <div class="relative">
              <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <i data-feather="check-circle" class="text-gray-400 w-4 h-4"></i>
              </div>
              <input type="password" v-model="form.confirmPassword"
                     class="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                     placeholder="••••••••" required />
            </div>
            <p v-if="passwordMismatch" class="text-red-500 text-xs mt-1 font-medium">
              * Mật khẩu không khớp
            </p>
          </div>

          <button
            type="submit"
            :disabled="loading"
            class="w-full mt-6 flex justify-center items-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-bold text-white bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 btn-glow transition-all duration-300 transform hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed">
            {{ loading ? "Đang xử lý..." : "Đăng Ký Thành Viên" }}
          </button>

          <div v-if="error" class="mt-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100 flex items-center">
            <i data-feather="alert-circle" class="w-4 h-4 mr-2"></i> {{ error }}
          </div>
          <div v-if="success" class="mt-4 p-3 bg-green-50 text-green-700 text-sm rounded-lg border border-green-100">
             <p class="flex items-center"><i data-feather="check" class="w-4 h-4 mr-2"></i> {{ success }}</p>
             <p v-if="registeredReaderCode" class="mt-2">Mã đọc giả: <strong class="text-base">{{ registeredReaderCode }}</strong></p>
             <p v-if="registeredReaderCode" class="mt-1">Hãy dùng mã này và mật khẩu vừa tạo để đăng nhập.</p>
             <button v-if="registeredReaderCode" type="button" @click="goToLogin"
                     class="mt-3 px-4 py-2 rounded-lg bg-cyan-600 text-white font-semibold hover:bg-cyan-700">
               Đăng nhập bằng mã này
             </button>
          </div>
        </form>

        <div class="mt-6 text-center border-t border-gray-100 pt-4">
          <p class="text-sm text-gray-600">
            Bạn đã có thẻ thư viện?
            <router-link :to="{ name: 'login' }" class="font-bold text-cyan-600 hover:text-cyan-500 transition-colors">
              Đăng nhập ngay
            </router-link>
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, computed, onMounted, onUpdated } from "vue";
import { useRouter } from "vue-router";
import http from "@/api/http";

const router = useRouter();
const loading = ref(false);
const error = ref("");
const success = ref("");
const registeredReaderCode = ref("");

// Khai báo form khớp với các ô input bên trên
const form = reactive({
  HoLot: "",
  Ten: "",
  email: "",
  dienThoai: "",
  diaChi: "",
  Phai: "",
  password: "",
  confirmPassword: ""
});

const passwordMismatch = computed(() => {
  return form.password && form.confirmPassword && form.password !== form.confirmPassword;
});

async function submit() {
  if (passwordMismatch.value) {
    error.value = "Mật khẩu xác nhận không trùng khớp!";
    return;
  }

  loading.value = true;
  error.value = "";
  success.value = "";
  registeredReaderCode.value = "";

  try {
    const { data } = await http.post("/auth/register", {
      HoLot: form.HoLot,
      Ten: form.Ten,
      email: form.email,
      DienThoai: form.dienThoai,
      DiaChi: form.diaChi,
      Phai: form.Phai,
      Password: form.password
    });

    registeredReaderCode.value = data?.readerCode || data?.user?._id || "";
    if (!registeredReaderCode.value) {
      throw new Error("Đăng ký thành công nhưng không nhận được mã đọc giả");
    }

    success.value = "Đăng ký thành công!";

  } catch (e) {
    error.value = e?.response?.data?.message || "Đăng ký thất bại.";
  } finally {
    loading.value = false;
  }
}

function goToLogin() {
  router.push({ name: "login", query: { code: registeredReaderCode.value } });
}

const loadIcons = () => {
  if (window.feather) window.feather.replace();
};

onMounted(loadIcons);
onUpdated(loadIcons);
</script>

<style scoped>
/* Gradient Xanh Ngọc - Xanh Dương (Knowledge style) */
.gradient-bg { background: linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%); }
.btn-glow:hover { box-shadow: 0 0 15px rgba(6, 182, 212, 0.5); }
</style>