<template>
  <div class="space-y-12 pb-16 text-gray-800">
    <!-- Hero Section: Vòng ngoài màu xanh nhạt thanh lịch, bên trong sáng sủa -->
    <section class="relative bg-gradient-to-tr from-blue-100 via-indigo-50 to-sky-100 text-gray-900 py-20 px-8 md:px-16 rounded-3xl shadow-md border border-blue-200/60 overflow-hidden">
        <!-- Đốm sáng trang trí nền nhẹ nhàng -->
        <div class="absolute -top-24 -right-24 w-96 h-96 bg-blue-300/20 rounded-full blur-3xl pointer-events-none"></div>
        <div class="absolute -bottom-24 -left-24 w-96 h-96 bg-indigo-300/20 rounded-full blur-3xl pointer-events-none"></div>

        <div class="relative z-10 max-w-3xl space-y-4">
            <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-600/10 border border-blue-600/20 text-blue-700 text-xs font-bold tracking-wider uppercase shadow-sm">
                <span class="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span> Kho lưu trữ trực tuyến
            </div>
            <h1 class="text-4xl md:text-6xl font-black tracking-tight text-gray-900 leading-tight">
                Tủ Sách <span class="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Số</span>
            </h1>
            <p class="text-gray-600 text-lg md:text-xl font-normal leading-relaxed max-w-2xl">
                Khám phá kho sách điện tử đa dạng, cập nhật liên tục và mượn sách dễ dàng chỉ với vài cú click.
            </p>
            
            <div class="pt-2">
                <a href="#books-section" class="inline-flex items-center gap-3 bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-xl font-bold transition-all shadow-md shadow-blue-600/20 hover:scale-[1.02] active:scale-95">
                    <i data-feather="play" class="w-5 h-5 fill-current"></i>
                    Bắt Đầu Khám Phá
                </a>
               
                <div class="pt-6">
                    <p class="text-xs font-bold text-gray-500 mb-3 uppercase tracking-wider">Chủ đề nổi bật:</p>
                    <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                        <button 
                            v-for="category in ['Tất cả thể loại', 'Văn học', 'Lịch sử', 'Địa lý', 'Khoa học', 'Công nghệ', 'Kinh tế', 'Trinh thám', 'Tâm lý học', 'Ngoại ngữ', 'Thiếu nhi', 'Kỹ năng sống']" 
                            :key="category"
                            @click="selectedCategory = category"
                            class="px-3 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm border cursor-pointer text-center truncate"
                            :class="selectedCategory === category 
                                ? 'bg-blue-600 text-white border-blue-600 shadow-md scale-[1.02] shadow-blue-600/30' 
                                : 'bg-white/90 backdrop-blur-md text-gray-700 border-blue-200 hover:bg-blue-50'"
                        >
                            {{ category }}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Kho sách Section -->
    <section id="books-section" class="scroll-mt-24">
        <div class="container mx-auto">
            <!-- Tiêu đề phần -->
            <div class="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4 border-b border-gray-200 pb-4">
                <div>
                    <h2 class="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-wide flex items-center gap-3">
                        <span class="w-1.5 h-8 bg-blue-600 rounded-full"></span>
                        Danh Sách Sách Mới Nhất
                    </h2>
                </div>
                <span class="text-sm text-gray-500 font-medium">Hiển thị {{ paginatedBooks.length }} / {{ filteredBooks.length }} kết quả</span>
            </div>

            <!-- Thanh tìm kiếm -->
            <div class="mb-10 flex flex-col md:flex-row gap-4 justify-between items-center bg-white p-5 rounded-2xl shadow-sm border border-gray-200">
                <div class="relative w-full md:w-96">
                    <input 
                        v-model="searchText"
                        type="text" 
                        placeholder="Tìm kiếm theo tên sách..." 
                        class="w-full pl-11 pr-4 py-3 bg-gray-50 text-gray-900 placeholder-gray-400 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-600 transition text-sm"
                    >
                    <span class="absolute left-3.5 top-3.5 text-gray-400">
                        <i data-feather="search" class="w-4 h-4"></i>
                    </span>
                </div>
            </div>

            <!-- Loading Spinner -->
            <div v-if="isLoading" class="text-center py-24">
                <div class="animate-spin rounded-full h-12 w-12 border-2 border-blue-600 border-t-transparent mx-auto mb-4"></div>
                <p class="text-gray-500 font-medium">Đang tải dữ liệu hệ thống...</p>
            </div>

            <!-- Danh sách sách dạng Grid -->
            <div v-else>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 min-h-[500px]">
                    <div 
                        v-for="book in paginatedBooks" 
                        :key="book._id" 
                        class="book-card group bg-white rounded-2xl shadow-sm hover:shadow-xl overflow-hidden border border-gray-200 flex flex-col transition-all duration-300 hover:-translate-y-1.5"
                    >
                        <!-- Khung chứa ảnh / Poster (Bấm vào để xem chi tiết) -->
                        <div class="relative h-72 overflow-hidden bg-gray-100 cursor-pointer" @click="goToDetail(book._id)">
                           <img 
                                :src="book.image || 'https://placehold.co/300x400?text=No+Image'" 
                                :alt="book.tensach"
                                class="w-full h-full object-contain p-4 transition-transform duration-700 group-hover:scale-105"
                                @error="$event.target.src='https://placehold.co/300x400?text=Error'"
                            >
                            <!-- Badge Giá tiền -->
                            <div class="absolute top-3 right-3 bg-white/90 backdrop-blur-md border border-gray-200 text-gray-900 text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm">
                                {{ Number(book.dongia).toLocaleString() }} đ
                            </div>
                        </div>

                        <!-- Thông tin chi tiết sách -->
                        <div class="p-6 flex flex-col flex-grow space-y-3">
                            <h3 class="font-bold text-lg text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1 cursor-pointer" :title="book.tensach" @click="goToDetail(book._id)">
                                {{ book.tensach }}
                            </h3>
                            
                            <div class="space-y-1.5 text-sm text-gray-500">
                                <p class="flex items-center gap-2">
                                    <i data-feather="user" class="w-3.5 h-3.5 text-gray-400"></i> 
                                    <span>Tác giả: <strong class="text-gray-700 font-medium">{{ book.tacgia }}</strong></span>
                                </p>
                                <p class="flex items-center gap-2 text-xs">
                                    <i data-feather="calendar" class="w-3.5 h-3.5 text-gray-400"></i> 
                                    <span>Năm XB: {{ book.namxuatban }}</span>
                                </p>
                                <!-- Hiển thị tiền cọc cố định -->
                                <p class="flex items-center gap-2 text-xs font-semibold text-blue-600">
                                    <i data-feather="shield" class="w-3.5 h-3.5 text-blue-500"></i> 
                                    <span>Tiền cọc cố định: 50.000 đ</span>
                                </p>
                            </div>

                            <div class="pt-2 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                                <!-- Số lượt đã mượn -->
                                <div class="flex items-center gap-1">
                                    <i data-feather="repeat" class="w-3.5 h-3.5 text-blue-500"></i>
                                    <span>Đã mượn: <strong class="text-gray-700">{{ book.borrowCount || 0 }}</strong></span>
                                </div>

                                <!-- Điểm đánh giá sao -->
                                <div class="flex items-center gap-1 font-semibold text-amber-500">
                                    <i data-feather="star" class="w-3.5 h-3.5 fill-amber-400 text-amber-400"></i>
                                    <span>{{ book.rating !== undefined ? Number(book.rating).toFixed(1) : '5.0' }}</span>
                                    <span class="text-gray-400">({{ book.reviewCount || 0 }} lượt)</span>
                                </div>
                            </div>

                            <!-- Kho và Nút Thêm vào giỏ -->
                            <div class="mt-auto pt-4 border-t border-gray-100 flex justify-between items-center">
                                <div>
                                    <span class="block text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Tình trạng</span>
                                    <span 
                                        class="font-semibold text-xs inline-flex items-center gap-1.5 mt-0.5" 
                                        :class="book.soquyen > 0 ? 'text-emerald-600' : 'text-rose-600'"
                                    >
                                        <span class="w-1.5 h-1.5 rounded-full" :class="book.soquyen > 0 ? 'bg-emerald-500' : 'bg-rose-500'"></span>
                                        {{ book.soquyen > 0 ? `Còn ${book.soquyen} cuốn` : 'Hết hàng' }}
                                    </span>
                                </div>
                                
                                <button 
                                    @click="handleAddToCart(book)" 
                                    :disabled="book.soquyen <= 0"
                                    class="px-4 py-2.5 rounded-xl font-semibold transition-all text-xs flex items-center gap-2 shadow-sm cursor-pointer"
                                    :class="book.soquyen > 0 
                                        ? 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95 shadow-blue-600/20' 
                                        : 'bg-gray-100 text-gray-400 cursor-not-allowed'"
                                >
                                    <i data-feather="shopping-cart" class="w-3.5 h-3.5"></i>
                                    {{ book.soquyen > 0 ? 'Mượn ngay' : 'Hết sách' }}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Trạng thái Không tìm thấy kết quả -->
                <div v-if="filteredBooks.length === 0" class="text-center py-20 bg-white rounded-2xl border border-gray-200 mt-6 shadow-sm">
                    <img src="https://cdni.iconscout.com/illustration/premium/thumb/search-result-not-found-2130361-1800925.png" alt="Not found" class="w-36 mx-auto opacity-50 mb-4">
                    <p class="text-gray-500 font-medium">Không tìm thấy cuốn sách nào phù hợp với từ khóa của bạn.</p>
                </div>

                <!-- Phân trang -->
                <div v-if="totalPages > 1" class="flex justify-center items-center gap-2 mt-14">
                    <button 
                        @click="changePage(currentPage - 1)" 
                        :disabled="currentPage === 1"
                        class="p-2.5 bg-white border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition shadow-sm cursor-pointer"
                    >
                        <i data-feather="chevron-left" class="w-4 h-4"></i>
                    </button>

                    <button 
                        v-for="page in totalPages" 
                        :key="page"
                        @click="changePage(page)"
                        class="w-10 h-10 rounded-xl font-bold text-sm transition-all shadow-sm flex items-center justify-center cursor-pointer"
                        :class="currentPage === page ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20 border border-blue-600' : 'bg-white border border-gray-200 hover:bg-gray-50 text-gray-700'"
                    >
                        {{ page }}
                    </button>

                    <button 
                        @click="changePage(currentPage + 1)" 
                        :disabled="currentPage === totalPages"
                        class="p-2.5 bg-white border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition shadow-sm cursor-pointer"
                    >
                        <i data-feather="chevron-right" class="w-4 h-4"></i>
                    </button>
                </div>
            </div>
        </div>
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch, nextTick } from 'vue';
import { listBooks } from '@/api/books.api';
import { useCartStore } from '@/stores/cart.store';
import { useAuthStore } from '@/stores/auth.store';
import { useRouter } from 'vue-router';
import Swal from 'sweetalert2';

const cartStore = useCartStore();
const auth = useAuthStore();
const router = useRouter();

const books = ref([]);
const searchText = ref("");
const selectedCategory = ref("Tất cả thể loại");
const isLoading = ref(false);

const currentPage = ref(1);
const itemsPerPage = 6; 

const updateIcons = () => {
    nextTick(() => {
        if (window.feather) window.feather.replace();
    });
};

// Hàm chuyển hướng sang trang chi tiết sách
const goToDetail = (bookId) => {
    router.push(`/books/${bookId}`);
};

const retrieveBooks = async () => {
    isLoading.value = true;
    try {
        const response = await listBooks();
        console.log("Dữ liệu nhận từ API:", response);
        
        if (Array.isArray(response)) {
            books.value = response;
        } else if (Array.isArray(response?.data)) {
            books.value = response.data;
        } else if (Array.isArray(response?.items)) {
            books.value = response.items;
        } else if (Array.isArray(response?.books)) {
            books.value = response.books;
        } else {
            books.value = [];
        }
    } catch (error) {
        console.error("Lỗi chi tiết khi tải sách:", error);
    } finally {
        isLoading.value = false;
        updateIcons();
    }
};

const filteredBooks = computed(() => {
    return books.value.filter((book) => {
        const bookName = book.tensach || ""; 
        const matchName = bookName.toLowerCase().includes(searchText.value.toLowerCase());
        const matchCategory = selectedCategory.value === "Tất cả thể loại" || book.TheLoai === selectedCategory.value;
        return matchName && matchCategory;
    });
});

const totalPages = computed(() => {
    return Math.ceil(filteredBooks.value.length / itemsPerPage);
});

const paginatedBooks = computed(() => {
    const start = (currentPage.value - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return filteredBooks.value.slice(start, end);
});

const changePage = (page) => {
    if (page >= 1 && page <= totalPages.value) {
        currentPage.value = page;
        document.getElementById('books-section')?.scrollIntoView({ behavior: 'smooth' });
    }
};

watch([searchText, selectedCategory], () => {
    currentPage.value = 1;
});

watch(currentPage, () => {
    updateIcons();
});

const handleAddToCart = (book) => {
    cartStore.addToCart(book);
    const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 1500,
        timerProgressBar: true,
        didOpen: (toast) => {
            toast.addEventListener('mouseenter', Swal.stopTimer)
            toast.addEventListener('mouseleave', Swal.resumeTimer)
        }
    })
    Toast.fire({
        icon: 'success',
        title: 'Đã thêm vào giỏ hàng thành công!'
    })
};

onMounted(() => {
    retrieveBooks();
});
</script>