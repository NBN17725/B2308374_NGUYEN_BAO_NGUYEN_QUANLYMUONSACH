<script setup>
import { ref, onMounted, nextTick, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useCartStore } from '@/stores/cart.store';
import { useAuthStore } from '@/stores/auth.store';
import http from "@/api/http"; 
import Swal from 'sweetalert2';

const cartStore = useCartStore();
const authStore = useAuthStore();
const router = useRouter();
const FIXED_DEPOSIT = 50000;

// --- LOGIC TÍNH NGÀY (CHỈ CHO MƯỢN TỐI ĐA 7 NGÀY) ---
const addDays = (dateString, days) => {
    const result = new Date(dateString);
    result.setDate(result.getDate() + days);
    return result.toISOString().split('T')[0];
};

const today = new Date().toISOString().split('T')[0];
const defaultReturn = addDays(today, 7); 

const borrowDate = ref(today);
const returnDate = ref(defaultReturn);
const note = ref("");
const loading = ref(false);

const maxReturnDate = computed(() => {
    return addDays(borrowDate.value, 7);
});

// Mỗi đầu sách trong giỏ tương ứng một phiếu mượn và một khoản cọc cố định.
const totalDeposit = computed(() => {
    if (!cartStore.items) return 0;
    return cartStore.items.length * FIXED_DEPOSIT;
});

const updateIcons = () => {
    nextTick(() => {
        if (window.feather) window.feather.replace();
    });
};

const handleSubmit = async () => {
    // 1. Check đăng nhập
    if (!authStore.user) {
        Swal.fire({
            icon: 'warning',
            title: 'Chưa đăng nhập',
            text: 'Bạn cần đăng nhập để thực hiện mượn sách!',
            confirmButtonText: 'Đăng nhập ngay',
            showCancelButton: true,
            cancelButtonText: 'Để sau'
        }).then((result) => {
            if (result.isConfirmed) {
                router.push('/login');
            }
        });
        return;
    }
    
    // 2. Check giỏ hàng
    if (!cartStore.items || cartStore.items.length === 0) {
        Swal.fire({
            icon: 'info',
            title: 'Giỏ hàng trống',
            text: 'Hãy chọn vài cuốn sách trước nhé!',
        });
        return;
    }

    // 3. VALIDATE NGÀY TRẢ
    if (returnDate.value > maxReturnDate.value) {
        Swal.fire({
            icon: 'error',
            title: 'Ngày trả không hợp lệ',
            text: 'Quy định: Bạn chỉ được mượn tối đa 7 ngày!',
        });
        returnDate.value = maxReturnDate.value; 
        return;
    }
    
    if (returnDate.value < borrowDate.value) {
        Swal.fire({
            icon: 'error',
            title: 'Ngày trả không hợp lệ',
            text: 'Ngày trả không được nhỏ hơn ngày mượn!',
        });
        return;
    }

    // 4. XÁC NHẬN MƯỢN
    const confirmResult = await Swal.fire({
        title: 'Xác nhận mượn sách?',
        text: `Bạn muốn mượn ${cartStore.totalItems} cuốn sách này (Tổng tiền cọc: ${totalDeposit.value.toLocaleString()} đ)?`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Đồng ý mượn',
        cancelButtonText: 'Hủy bỏ'
    });

    if (!confirmResult.isConfirmed) return;

    loading.value = true;
    let successCount = 0;
    let failCount = 0;
    let errorMessages = [];

    // 5. Gửi API 
    const userId = authStore.user?.sub || authStore.user?._id || authStore.user?.id || authStore.user?.MADOCGIA;

    if (!userId) {
        loading.value = false;
        Swal.fire({
            icon: 'error',
            title: 'Lỗi xác thực',
            text: 'Không tìm thấy thông tin người dùng. Vui lòng đăng nhập lại!'
        });
        return;
    }

    const promises = cartStore.items.map(async (book) => {
        const bookId = book._id || book.MASACH || book.id;
        const payload = {
            MADOCGIA: userId,
            MASACH: bookId,
            NGAYMUON: borrowDate.value,
            dueDate: returnDate.value,
            note: note.value
        };

        try {
            await http.post('/loans', payload);
            return { success: true, book };
        } catch (error) {
            const msg = error.response?.data?.message || error.message;
            return { success: false, book, message: msg };
        }
    });

    const results = await Promise.allSettled(promises);

    results.forEach((res) => {
        if (res.status === 'fulfilled') {
            if (res.value.success) {
                successCount++;
            } else {
                failCount++;
                const bookName = res.value.book.TENSACH || res.value.book.tensach || 'Sách';
                errorMessages.push(`- ${bookName}: ${res.value.message}`);
            }
        } else {
            failCount++;
            errorMessages.push(`- Lỗi hệ thống: ${res.reason}`);
        }
    });

    loading.value = false;

    // 6. Kết quả cuối cùng
    if (successCount > 0 && failCount === 0) {
        Swal.fire({
            icon: 'success',
            title: 'Hoàn tất!',
            text: `Đã gửi yêu cầu mượn ${successCount} cuốn sách. Vui lòng chờ admin duyệt.`,
            confirmButtonText: 'OK'
        }).then(() => {
            cartStore.clearCart(); 
            router.push('/'); 
        });     
    } else if (successCount > 0 && failCount > 0) {
        Swal.fire({
            icon: 'warning',
            title: 'Hoàn tất một phần',
            html: `Thành công: ${successCount} cuốn.<br>Thất bại: ${failCount} cuốn.<br><br><div style="text-align: left; font-size: 13px; color: red;">${errorMessages.join('<br>')}</div>`,
            confirmButtonText: 'OK'
        }).then(() => {
            router.push('/');
        });
    } else {
        Swal.fire({
            icon: 'error',
            title: 'Mượn thất bại',
            html: `Không thể tạo phiếu mượn.<br><div style="text-align: left; font-size: 13px; color: red; margin-top: 10px;">${errorMessages.join('<br>')}</div>`,
            confirmButtonText: 'Đóng'
        });
    }   
};

onMounted(() => {
    updateIcons();
});
</script>

<template>
    <div class="container mx-auto px-4 max-w-6xl py-8">
        <h1 class="text-3xl font-bold text-gray-800 mb-8 flex items-center gap-2">
            <i data-feather="shopping-cart" class="text-blue-600"></i>
            Giỏ Sách Của Bạn
        </h1>

        <div v-if="!cartStore.items || cartStore.items.length === 0" class="text-center py-16 bg-white rounded-lg shadow-sm border border-gray-100">
            <div class="text-6xl mb-4">🛒</div> 
            <p class="text-gray-500 text-lg mb-6">Chưa có cuốn sách nào trong giỏ.</p>
            <router-link to="/" class="bg-blue-600 text-white px-6 py-3 rounded-full hover:bg-blue-700 transition font-medium">
                Quay lại chọn sách
            </router-link>
        </div>

        <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div class="lg:col-span-2 space-y-4">
                <div v-for="book in cartStore.items" :key="book._id || book.MASACH" class="flex gap-4 bg-white p-4 rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition relative group">
                    <img :src="book.image || 'https://placehold.co/100x150'" class="w-24 h-32 object-cover rounded border" @error="$event.target.src='https://placehold.co/100x150'">
                    <div class="flex-grow flex flex-col justify-between">
                        <div>
                            <h3 class="font-bold text-lg text-gray-800 line-clamp-2">{{ book.TENSACH || book.tensach }}</h3>
                            <p class="text-gray-500 text-sm mb-1">Tác giả: {{ book["NGUONGOC/TACGIA"] || book.tacgia || 'Đang cập nhật' }}</p>
                            <p class="text-blue-600 font-bold text-lg mt-1">{{ Number(book.DONGIA || book.dongia || 0).toLocaleString() }} đ</p>
                            <p class="text-xs text-gray-500 mt-0.5">Tiền cọc: <span class="font-semibold text-gray-700">{{ FIXED_DEPOSIT.toLocaleString() }} đ</span></p>
                        </div>
                        <div class="flex justify-end mt-2">
                            <button @click="cartStore.removeItem(book._id || book.MASACH)" class="flex items-center gap-1 text-red-500 hover:text-red-700 transition text-sm font-medium px-2 py-1 rounded hover:bg-red-50 cursor-pointer">
                                <i data-feather="trash-2" class="w-4 h-4"></i> Xóa
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="lg:col-span-1">
                <div class="bg-white p-6 rounded-lg shadow-lg border border-blue-100 sticky top-24">
                    <h3 class="font-bold text-xl mb-4 text-gray-800 border-b pb-2">Thông tin phiếu mượn</h3>
                    <div class="space-y-4 mb-6">
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1">Người mượn</label>
                            <div class="w-full border rounded px-3 py-2 bg-gray-50 text-gray-700 font-medium">
                                {{ authStore.user?.fullName || authStore.user?.Ten || 'Chưa đăng nhập' }}
                            </div>
                        </div>

                        <div class="grid grid-cols-2 gap-3">
                            <div>
                                <label class="block text-sm text-gray-600 mb-1">Ngày mượn</label>
                                <input v-model="borrowDate" type="date" class="w-full border rounded px-3 py-2 bg-gray-50 text-gray-500" readonly>
                            </div>
                            <div>
                                <label class="block text-sm text-gray-600 mb-1">
                                    Ngày trả <span class="text-red-500 text-xs">(Max 7 ngày)</span>
                                </label>
                                <input 
                                    v-model="returnDate" 
                                    type="date" 
                                    :min="borrowDate"
                                    :max="maxReturnDate"
                                    class="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                                >
                            </div>
                        </div>
                        <div>
                            <label class="block text-sm text-gray-600 mb-1">Ghi chú</label>
                            <textarea v-model="note" rows="3" class="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"></textarea>
                        </div>
                    </div>

                    <div class="border-t pt-4 mb-6 space-y-2">
                        <div class="flex justify-between text-gray-600">
                            <span>Số lượng sách:</span>
                            <span class="font-bold">{{ cartStore.totalItems }} cuốn</span>
                        </div>
                        <!-- 💰 Hiển thị tổng tiền cọc -->
                        <div class="flex justify-between text-gray-800 font-bold">
                            <span>Tổng tiền cọc (50.000 đ/cuốn):</span>
                            <span class="text-blue-600">{{ totalDeposit.toLocaleString() }} đ</span>
                        </div>
                        <p class="text-[11px] text-gray-500 italic mt-1">(*) Tiền cọc sẽ được hoàn lại khi trả sách đúng hạn. Trễ hạn phạt 10% giá sách mỗi ngày; tiền phạt được trừ từ cọc, phần vượt cọc cần thanh toán thêm.</p>
                    </div>

                    <button @click="handleSubmit" :disabled="loading" class="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition shadow-lg disabled:bg-gray-400 flex justify-center items-center gap-2 cursor-pointer">
                        <span v-if="loading" class="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
                        <span v-else>Xác Nhận Mượn Sách</span>
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>