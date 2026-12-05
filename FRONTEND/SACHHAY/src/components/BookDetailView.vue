<template>
  <div class="container mx-auto px-4 max-w-5xl py-8">
    <!-- Nút quay lại -->
    <button @click="router.back()" class="flex items-center gap-2 text-gray-600 hover:text-blue-600 mb-6 transition font-medium cursor-pointer">
      <i data-feather="arrow-left" class="w-4 h-4"></i> Quay lại
    </button>

    <!-- Loading -->
    <div v-if="loading" class="text-center py-24">
      <div class="animate-spin rounded-full h-12 w-12 border-2 border-blue-600 border-t-transparent mx-auto mb-4"></div>
      <p class="text-gray-500 font-medium">Đang tải thông tin sách...</p>
    </div>

    <div v-else-if="book" class="space-y-12">
      <!-- 1. THÔNG TIN CHÍNH CỦA SÁCH -->
      <div class="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
        <!-- Ảnh bìa -->
        <div class="md:col-span-1 flex justify-center items-start bg-gray-50 p-6 rounded-xl border border-gray-100">
          <img :src="book.image || 'https://placehold.co/300x400?text=No+Image'" :alt="book.TENSACH" class="w-64 h-80 object-contain rounded-lg shadow-md">
        </div>

        <!-- Chi tiết -->
        <div class="md:col-span-2 flex flex-col justify-between space-y-6">
          <div>
            <span class="px-3 py-1 bg-blue-50 text-blue-600 text-xs font-bold rounded-full border border-blue-100 inline-block mb-3">
              {{ book.TheLoai || 'Thể loại chung' }}
            </span>
            <h1 class="text-3xl font-black text-gray-900 mb-2">{{ book.TENSACH }}</h1>
            <p class="text-gray-600 text-sm mb-4">
              Tác giả / Nguồn gốc: <strong class="text-gray-800">{{ book["NGUONGOC/TACGIA"] || 'Đang cập nhật' }}</strong> | 
              Nhà xuất bản: <strong class="text-gray-800">{{ book.publisherName || 'Đang cập nhật' }}</strong> |
              Năm XB: <strong class="text-gray-800">{{ book.NAMXUATBAN }}</strong>
            </p>
            
            <div class="flex items-center gap-6 py-3 border-y border-gray-100 my-4">
              <div>
                <span class="block text-xs text-gray-400 uppercase tracking-wider font-semibold">Đơn giá sách</span>
                <span class="text-xl font-bold text-blue-600">{{ Number(book.DONGIA || 0).toLocaleString() }} đ</span>
              </div>
              <div class="border-l pl-6">
                <span class="block text-xs text-gray-400 uppercase tracking-wider font-semibold">Tiền cọc cố định</span>
                <span class="text-xl font-bold text-gray-800">50.000 đ</span>
              </div>
              <div class="border-l pl-6">
                <span class="block text-xs text-gray-400 uppercase tracking-wider font-semibold">Tình trạng kho</span>
                <span :class="book.SOQUYEN > 0 ? 'text-emerald-600' : 'text-rose-600'" class="font-bold text-sm inline-flex items-center gap-1.5 mt-0.5">
                  <span class="w-2 h-2 rounded-full" :class="book.SOQUYEN > 0 ? 'bg-emerald-500' : 'bg-rose-500'"></span>
                  {{ book.SOQUYEN > 0 ? `Còn ${book.SOQUYEN} cuốn` : 'Hết sách' }}
                </span>
              </div>
            </div>

            <!-- Tóm tắt / Mô tả sách -->
            <div class="space-y-2">
              <h3 class="font-bold text-gray-900 text-base">Tóm tắt nội dung</h3>
              <p class="text-gray-600 text-sm leading-relaxed whitespace-pre-line">
                {{ book.description || book.tomtat || 'Chưa có phần tóm tắt nội dung cho cuốn sách này.' }}
              </p>
            </div>
          </div>

          <!-- Nút mượn ngay / Thêm giỏ hàng -->
          <div class="pt-4 flex gap-4">
            <button 
              @click="handleAddToCart" 
              :disabled="book.SOQUYEN <= 0"
              class="flex-1 bg-blue-600 text-white font-bold py-3.5 px-6 rounded-xl hover:bg-blue-700 transition shadow-lg shadow-blue-600/20 flex justify-center items-center gap-2 cursor-pointer disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              <i data-feather="shopping-cart" class="w-4 h-4"></i>
              {{ book.SOQUYEN > 0 ? 'Thêm vào giỏ mượn sách' : 'Sách đã hết' }}
            </button>
          </div>
        </div>
      </div>

      <!-- 2. PHẦN ĐÁNH GIÁ SAO & BÌNH LUẬN (COMMENTS) -->
      <div class="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 space-y-8">
        <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-6">
          <div>
            <h3 class="text-xl font-bold text-gray-900 flex items-center gap-2">
              <i data-feather="message-square" class="text-blue-600 w-5 h-5"></i> Đánh giá & Bình luận từ đọc giả
            </h3>
            <p class="text-xs text-gray-500 mt-1">Chia sẻ cảm nhận hoặc đọc nhận xét từ những người đã mượn cuốn sách này.</p>
          </div>

          <!-- Điểm trung bình -->
          <div class="flex items-center gap-3 bg-blue-50 px-5 py-3 rounded-xl border border-blue-100">
            <div class="text-3xl font-black text-blue-600">{{ book.rating || '5.0' }}</div>
            <div class="text-xs text-gray-600">
              <div class="flex text-amber-400 mb-0.5">★★★★★</div>
              <span>{{ book.reviewCount || 0 }} lượt đánh giá</span>
            </div>
          </div>
        </div>

        <p v-if="reviewLoadError" class="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {{ reviewLoadError }}
        </p>

        <!-- Form gửi bình luận mới -->
        <form @submit.prevent="submitComment" class="bg-gray-50 p-6 rounded-xl border border-gray-200 space-y-4">
          <h4 class="font-bold text-gray-800 text-sm">Viết đánh giá của bạn</h4>
          
          <div class="flex items-center gap-2">
            <span class="text-sm text-gray-600 font-medium">Chất lượng sách:</span>
            <div class="flex gap-1 cursor-pointer text-amber-400 text-xl">
              <span v-for="star in 5" :key="star" @click="newComment.rating = star">
                {{ star <= newComment.rating ? '★' : '☆' }}
              </span>
            </div>
          </div>

          <div>
            <textarea 
              v-model="newComment.content" 
              rows="3" 
              placeholder="Nhập cảm nhận, đánh giá hoặc nhận xét của bạn về cuốn sách này..." 
              class="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
              required
            ></textarea>
          </div>

          <div class="flex justify-end">
            <button type="submit" class="bg-blue-600 text-white font-medium px-6 py-2 rounded-lg hover:bg-blue-700 transition text-sm shadow-sm cursor-pointer">
              Gửi Đánh Giá
            </button>
          </div>
        </form>

        <!-- Danh sách bình luận -->
        <div class="space-y-6">
          <div v-if="comments.length === 0 && !reviewLoadError" class="text-center py-8 text-gray-500 italic text-sm">
            Chưa có bình luận nào cho cuốn sách này. Hãy là người đầu tiên đánh giá!
          </div>

          <div v-for="(cmt, index) in comments" :key="cmt._id || index" class="p-5 rounded-xl border border-gray-100 bg-gray-50/50 space-y-2">
            <div class="flex justify-between items-center">
              <div class="font-bold text-gray-900 text-sm flex items-center gap-2">
                <span class="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                  {{ (cmt.userName || 'Đọc giả').charAt(0).toUpperCase() }}
                </span>
                {{ cmt.userName || 'Đọc giả' }}
              </div>
              <span class="text-xs text-gray-400">{{ cmt.createdAt }}</span>
            </div>
            
            <div class="text-amber-400 text-xs">
              {{ '★'.repeat(cmt.rating) }}{{ '☆'.repeat(5 - cmt.rating) }}
            </div>

            <p class="text-gray-700 text-sm leading-relaxed pl-10">
              {{ cmt.content }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useCartStore } from '@/stores/cart.store';
import { useAuthStore } from '@/stores/auth.store';
import http from '@/api/http';
import Swal from 'sweetalert2';

const route = useRoute();
const router = useRouter();
const cartStore = useCartStore();
const authStore = useAuthStore();

const book = ref(null);
const loading = ref(true);
const reviewLoadError = ref("");

const comments = ref([]);

const newComment = ref({
  rating: 5,
  content: ''
});

const updateIcons = () => {
  nextTick(() => {
    if (window.feather) window.feather.replace();
  });
};

const fetchBookDetail = async () => {
  loading.value = true;
  try {
    const bookId = route.params.id;
    const res = await http.get(`/books/${bookId}`);
    book.value = res.data;

    try {
      const reviewResponse = await http.get(`/books/${bookId}/reviews`);
      comments.value = (reviewResponse.data?.reviews || []).map((review) => ({
        ...review,
        createdAt: review.createdAt
          ? new Date(review.createdAt).toLocaleDateString('vi-VN')
          : ''
      }));
      book.value.reviewCount = Number(reviewResponse.data?.totalReviews || 0);
      if (reviewResponse.data?.averageRating !== undefined) {
        book.value.rating = Number(reviewResponse.data.averageRating);
      }
      reviewLoadError.value = "";
    } catch (error) {
      console.error("Lỗi tải đánh giá:", error);
      reviewLoadError.value = "Không tải được đánh giá. Thông tin sách vẫn đã tải.";
    }
  } catch (error) {
    console.error(error);
    Swal.fire('Lỗi', 'Không thể tải thông tin chi tiết sách', 'error');
  } finally {
    loading.value = false;
    updateIcons();
  }
};

const handleAddToCart = () => {
  if (book.value) {
    cartStore.addToCart(book.value);
    Swal.fire({
      icon: 'success',
      title: 'Đã thêm vào giỏ',
      text: 'Sách đã được đưa vào danh sách mượn của bạn!',
      timer: 1500,
      showConfirmButton: false
    });
  }
};

const submitComment = async () => {
  if (!authStore.user) {
    Swal.fire('Cần đăng nhập', 'Bạn phải đăng nhập để viết đánh giá!', 'warning');
    return;
  }

  try {
    const { data } = await http.post(`/books/${route.params.id}/reviews`, {
      rating: newComment.value.rating,
      comment: newComment.value.content
    });
    book.value.rating = Number(data.newRating);
    book.value.reviewCount = Number(data.totalReviews);
    comments.value.unshift({
      userName: authStore.user.fullName || authStore.user.Ten || 'Thành viên',
      rating: newComment.value.rating,
      content: newComment.value.content,
      createdAt: new Date().toLocaleDateString('vi-VN')
    });
    newComment.value.content = '';
    newComment.value.rating = 5;
    Swal.fire({
      icon: 'success',
      title: 'Thành công',
      text: 'Đánh giá của bạn đã được lưu!',
      timer: 1500,
      showConfirmButton: false
    });
  } catch (error) {
    Swal.fire('Lỗi', error.response?.data?.message || 'Không thể gửi đánh giá', 'error');
  }
};

onMounted(() => {
  fetchBookDetail();
});
</script>