<template>
    <div class="max-w-3xl mx-auto my-10 bg-white p-8 rounded-lg shadow-md border border-gray-200">
        <h2 class="text-2xl font-bold text-blue-700 mb-6 flex items-center gap-2">
            <i data-feather="settings"></i>
            Chỉnh sửa hồ sơ
        </h2>

        <form @submit.prevent="submitUpdate">
            <!-- KHU VỰC AVATAR -->
            <div class="flex flex-col items-center mb-8">
                <div class="relative group">
                    <img 
                        :src="localUser.avatar || defaultAvatar" 
                        alt="Avatar" 
                        class="w-28 h-28 rounded-full object-cover border-4 border-blue-100 shadow-md"
                    />
                    <label 
                        for="avatar-upload" 
                        class="absolute bottom-0 right-0 bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-full cursor-pointer shadow-lg transition transform hover:scale-105"
                        title="Đổi ảnh đại diện"
                    >
                        <i data-feather="camera" class="w-4 h-4"></i>
                    </label>
                    <input 
                        id="avatar-upload" 
                        type="file" 
                        accept="image/*" 
                        @change="handleAvatarChange" 
                        class="hidden" 
                    />
                </div>
                <span class="text-xs text-gray-500 mt-2">Bấm vào biểu tượng máy ảnh để đổi Avatar (tối đa 2MB)</span>
            </div>

            <!-- MÃ ĐỌC GIẢ & EMAIL -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Mã đọc giả</label>
                    <input :value="localUser._id" disabled class="w-full p-2.5 bg-gray-100 border border-gray-300 rounded cursor-not-allowed font-bold text-blue-700" />
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input :value="localUser.email" disabled class="w-full p-2.5 bg-gray-100 border border-gray-300 rounded cursor-not-allowed font-medium text-gray-500" />
                </div>
            </div>

            <div v-if="authStore.user?.role === 'reader'" class="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
                <div class="flex items-center justify-between gap-4">
                    <span class="font-semibold text-gray-800">Phiếu phạt hiện có</span>
                    <span class="text-lg font-bold text-amber-700">{{ localUser.penaltyCount }} / 5</span>
                </div>
                <p v-if="localUser.isLocked" class="mt-2 text-sm text-red-700">
                    Tài khoản đã bị khóa do có đủ 5 phiếu phạt.
                </p>
                <p v-else-if="localUser.penaltyCount >= 3" class="mt-2 text-sm text-amber-800">
                    Bạn không thể mượn sách trên 100.000đ và thời hạn mượn tối đa là 7 ngày.
                </p>
                <p v-else class="mt-2 text-sm text-gray-600">
                    Admin có thể giảm tối đa 1 phiếu mỗi tháng sau khi xác nhận bạn đã cải thiện việc trả sách đúng hạn.
                </p>
            </div>

            <!-- HỌ LÓT & TÊN -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                <div>
                    <label class="block text-sm font-bold text-gray-700 mb-1">Họ lót <span class="text-red-500">*</span></label>
                    <input v-model="localUser.HoLot" required type="text" placeholder="VD: Nguyễn Văn" class="w-full p-2.5 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                    <label class="block text-sm font-bold text-gray-700 mb-1">Tên <span class="text-red-500">*</span></label>
                    <input v-model="localUser.Ten" required type="text" placeholder="VD: An" class="w-full p-2.5 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
            </div>

            <!-- SỐ ĐIỆN THOẠI & PHÁI -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Số điện thoại</label>
                    <input v-model="localUser.DienThoai" type="text" class="w-full p-2.5 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Phái (Giới tính)</label>
                    <select v-model="localUser.Phai" class="w-full p-2.5 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none">
                        <option value="Nam">Nam</option>
                        <option value="Nữ">Nữ</option>
                        <option value="Khác">Khác</option>
                    </select>
                </div>
            </div>

            <!-- NGÀY SINH -->
            <div class="mb-4">
                 <label class="block text-sm font-medium text-gray-700 mb-1">Ngày sinh</label>
                 <input v-model="localUser.NgaySinh" type="date" class="w-full p-2.5 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>

            <!-- ĐỊA CHỈ -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Tỉnh / Thành phố</label>
                    <input 
                        v-model="addressForm.province" 
                        type="text" 
                        placeholder="VD: TP. Cần Thơ" 
                        class="w-full p-2.5 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none" 
                    />
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Xã / Phường</label>
                    <input 
                        v-model="addressForm.ward" 
                        type="text" 
                        placeholder="VD: Phường Xuân Khánh" 
                        class="w-full p-2.5 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none" 
                    />
                </div>
            </div>

            <!-- ĐỔI MẬT KHẨU -->
            <div class="border-t border-gray-200 pt-6 mt-6">
                <h3 class="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <i data-feather="lock" class="w-4 h-4"></i>
                    Đổi mật khẩu <span class="text-sm font-normal text-gray-500 ml-2">(Bỏ trống nếu không muốn đổi)</span>
                </h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Mật khẩu mới</label>
                        <input v-model="passwordForm.newPassword" type="password" class="w-full p-2.5 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Nhập lại mật khẩu</label>
                        <input v-model="passwordForm.confirmPassword" type="password" class="w-full p-2.5 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none" :class="{'border-red-500': passwordMismatch}" />
                        <p v-if="passwordMismatch" class="text-red-500 text-xs mt-1">Mật khẩu không khớp</p>
                    </div>
                </div>
            </div>

            <div class="flex justify-end gap-3 pt-4 border-t">
                <button type="button" @click="initForm" class="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition font-medium">Hủy / Đặt lại</button>
                <button type="button" @click="submitUpdate" :disabled="loading || passwordMismatch" class="px-6 py-2 bg-blue-600 text-white font-bold rounded hover:bg-blue-700 transition shadow-md flex items-center gap-2 disabled:opacity-70">
                    <span v-if="loading" class="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></span>
                    {{ loading ? 'Đang lưu...' : 'Lưu hồ sơ' }}
                </button>
            </div>
        </form>
    </div>
</template>

<script setup>
import { ref, onMounted, computed, watch, nextTick } from 'vue';
import { useAuthStore } from '@/stores/auth.store';
import { updateProfile } from '@/api/auth.api';
import Swal from 'sweetalert2'; 

const authStore = useAuthStore();
const loading = ref(false);

const defaultAvatar = "https://ui-avatars.com/api/?name=User&background=2563EB&color=fff&size=128";

const localUser = ref({ 
    _id: "", 
    email: "",
    HoLot: "", 
    Ten: "", 
    DienThoai: "", 
    Phai: "Nam", 
    NgaySinh: "", 
    avatar: "",
    penaltyCount: 0,
    isLocked: false,
});
const addressForm = ref({ province: "", ward: "" });
const passwordForm = ref({ newPassword: "", confirmPassword: "" });

const passwordMismatch = computed(() => {
    const { newPassword, confirmPassword } = passwordForm.value;
    if (!newPassword && !confirmPassword) return false;
    if (!newPassword || !confirmPassword) return true;
    return newPassword !== confirmPassword;
});

const updateIcons = () => {
    nextTick(() => { if (window.feather) window.feather.replace(); });
};

const formatDate = (isoStr) => {
    if (!isoStr) return "";
    try { return new Date(isoStr).toISOString().split('T')[0]; } catch (e) { return ""; }
};

const handleAvatarChange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
        Swal.fire({
            icon: 'warning',
            title: 'Ảnh quá lớn',
            text: 'Vui lòng chọn ảnh có dung lượng dưới 2MB!'
        });
        return;
    }

    try {
        const base64String = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const maxSize = 300;
                    let width = img.width;
                    let height = img.height;

                    if (width > height) {
                        if (width > maxSize) {
                            height *= maxSize / width;
                            width = maxSize;
                        }
                    } else {
                        if (height > maxSize) {
                            width *= maxSize / height;
                            height = maxSize;
                        }
                    }
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    resolve(canvas.toDataURL('image/jpeg', 0.8));
                };
                img.onerror = reject;
                img.src = e.target.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });

        localUser.value.avatar = base64String;
    } catch (error) {
        console.error("Lỗi đọc ảnh:", error);
        Swal.fire({
            icon: 'error',
            title: 'Lỗi',
            text: 'Không thể xử lý file ảnh này!'
        });
    }
};

const initForm = () => {
    if (authStore.user) {
        localUser.value = {
            _id: authStore.user._id || authStore.user.id || "",
            email: authStore.user.email || "",
            HoLot: authStore.user.HoLot || "",
            Ten: authStore.user.Ten || "",
            DienThoai: authStore.user.DienThoai || "",
            Phai: authStore.user.Phai || "Nam",
            NgaySinh: formatDate(authStore.user.NgaySinh),
            avatar: authStore.user.avatar || "",
            penaltyCount: Number(authStore.user.penaltyCount) || 0,
            isLocked: Boolean(authStore.user.isLocked),
        };

        if (authStore.user.DiaChi) {
            const parts = authStore.user.DiaChi.split(',').map(item => item.trim());
            addressForm.value.ward = parts[0] || "";
            addressForm.value.province = parts[1] || "";
        } else {
            addressForm.value.ward = "";
            addressForm.value.province = "";
        }

        passwordForm.value.newPassword = "";
        passwordForm.value.confirmPassword = "";
    }
};

watch(() => authStore.user, (newVal) => { if (newVal) initForm(); }, { immediate: true });

onMounted(async () => {
    updateIcons();
    await authStore.fetchMe();
    initForm();
});

const submitUpdate = async () => {
    if (passwordMismatch.value) {
        Swal.fire({
            icon: 'error',
            title: 'Lỗi mật khẩu',
            text: 'Mật khẩu xác nhận không khớp!',
            confirmButtonText: 'Đã hiểu'
        });
        return;
    }

    loading.value = true;

    try {
        const fullAddress = [addressForm.value.ward.trim(), addressForm.value.province.trim()]
            .filter(Boolean)
            .join(', ');

        const payload = {
            HoLot: localUser.value.HoLot,
            Ten: localUser.value.Ten,
            DiaChi: fullAddress,
            DienThoai: localUser.value.DienThoai,
            Phai: localUser.value.Phai,
            NgaySinh: localUser.value.NgaySinh || null,
            avatar: localUser.value.avatar
        };

        if (passwordForm.value.newPassword) {
            payload.Password = passwordForm.value.newPassword;
        }

        const res = await updateProfile(payload);
        if (res.data?.user) {
            authStore.user = { ...authStore.user, ...res.data.user };
            localStorage.setItem('user', JSON.stringify(authStore.user));
        }

        Swal.fire({
            icon: 'success',
            title: 'Thành công!',
            text: 'Hồ sơ của bạn đã được cập nhật.',
            confirmButtonColor: '#3085d6',
            confirmButtonText: 'OK'
        });

        passwordForm.value.newPassword = "";
        passwordForm.value.confirmPassword = "";

    } catch (error) {
        console.error(error);
        Swal.fire({
            icon: 'error',
            title: 'Thất bại',
            text: error.response?.data?.message || 'Lỗi cập nhật server (500)',
        });
    } finally {
        loading.value = false;
        updateIcons();
    }
};
</script>