<template>
  <div class="mx-auto max-w-3xl rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
    <header class="mb-6">
      <h1 class="text-2xl font-bold text-gray-800">Hồ sơ tài khoản</h1>
      <p class="mt-1 text-sm text-gray-500">Xem và cập nhật thông tin tài khoản quản trị.</p>
    </header>

    <p v-if="errorMessage" class="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">
      {{ errorMessage }}
    </p>

    <form class="space-y-6" @submit.prevent="saveProfile">
      <section>
        <h2 class="mb-4 text-lg font-semibold text-gray-800">Thông tin tài khoản</h2>
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">Mã nhân viên</label>
            <input :value="profile.code" disabled class="w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-gray-600">
          </div>
          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">Vai trò</label>
            <input :value="roleLabel" disabled class="w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-gray-600">
          </div>
          <div>
            <label for="admin-name" class="mb-1 block text-sm font-medium text-gray-700">Họ tên</label>
            <input id="admin-name" v-model.trim="profile.fullName" required class="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100">
          </div>
          <div>
            <label for="admin-phone" class="mb-1 block text-sm font-medium text-gray-700">Số điện thoại</label>
            <input id="admin-phone" v-model.trim="profile.phone" class="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100">
          </div>
          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">Email</label>
            <input :value="profile.email || 'Chưa cập nhật'" disabled class="w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-gray-600">
          </div>
          <div>
            <label for="admin-address" class="mb-1 block text-sm font-medium text-gray-700">Địa chỉ</label>
            <input id="admin-address" v-model.trim="profile.address" class="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100">
          </div>
          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">Ngày tạo tài khoản</label>
            <input :value="formatDate(profile.createdAt)" disabled class="w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-gray-600">
          </div>
        </div>
      </section>

      <section class="border-t border-gray-100 pt-6">
        <h2 class="mb-1 text-lg font-semibold text-gray-800">Đổi mật khẩu</h2>
        <p class="mb-4 text-sm text-gray-500">Để trống nếu bạn không muốn đổi mật khẩu.</p>
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="new-password" class="mb-1 block text-sm font-medium text-gray-700">Mật khẩu mới</label>
            <input id="new-password" v-model="passwordForm.newPassword" type="password" autocomplete="new-password" class="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100">
          </div>
          <div>
            <label for="confirm-password" class="mb-1 block text-sm font-medium text-gray-700">Nhập lại mật khẩu</label>
            <input id="confirm-password" v-model="passwordForm.confirmPassword" type="password" autocomplete="new-password" class="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100">
            <p v-if="passwordMismatch" class="mt-1 text-xs text-red-600">Mật khẩu nhập lại chưa khớp.</p>
          </div>
        </div>
      </section>

      <div class="flex justify-end border-t border-gray-100 pt-5">
        <button type="submit" :disabled="loading || passwordMismatch" class="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
          {{ loading ? "Đang lưu..." : "Lưu thay đổi" }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import Swal from "sweetalert2";
import { getMe, updateProfile } from "@/api/auth.api";
import { useAuthStore } from "@/stores/auth.store";

const authStore = useAuthStore();
const loading = ref(false);
const errorMessage = ref("");
const profile = reactive({
  code: "",
  fullName: "",
  role: "",
  phone: "",
  address: "",
  email: "",
  createdAt: null,
});
const passwordForm = reactive({ newPassword: "", confirmPassword: "" });
const passwordMismatch = computed(() => {
  const { newPassword, confirmPassword } = passwordForm;
  return Boolean(newPassword || confirmPassword) && newPassword !== confirmPassword;
});
const roleLabel = computed(() => profile.role === "admin" ? "Quản trị viên" : "Nhân viên");

function applyUser(user) {
  profile.code = user.code || user.MSNV || user._id || "";
  profile.fullName = user.fullName || user.HoTenNV || "";
  profile.role = user.role || "";
  profile.phone = user.phone || user.SoDienThoai || "";
  profile.address = user.address || user.DiaChi || "";
  profile.email = user.email || "";
  profile.createdAt = user.createdAt || user.CreatedAt || null;
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("vi-VN");
}

onMounted(async () => {
  try {
    const { data } = await getMe();
    if (!data?.user) throw new Error("Không tải được hồ sơ tài khoản.");
    authStore.user = { ...authStore.user, ...data.user };
    applyUser(data.user);
  } catch (error) {
    errorMessage.value = error.response?.data?.message || error.message || "Không tải được hồ sơ tài khoản.";
  }
});

async function saveProfile() {
  if (passwordMismatch.value) return;

  loading.value = true;
  errorMessage.value = "";
  try {
    const payload = {
      fullName: profile.fullName,
      phone: profile.phone,
      address: profile.address,
    };
    if (passwordForm.newPassword) payload.Password = passwordForm.newPassword;

    const { data } = await updateProfile(payload);
    if (data?.user) {
      authStore.user = { ...authStore.user, ...data.user };
      applyUser(data.user);
    }
    passwordForm.newPassword = "";
    passwordForm.confirmPassword = "";
    await Swal.fire("Thành công", "Thông tin hồ sơ đã được cập nhật.", "success");
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Không cập nhật được hồ sơ.";
  } finally {
    loading.value = false;
  }
}
</script>
