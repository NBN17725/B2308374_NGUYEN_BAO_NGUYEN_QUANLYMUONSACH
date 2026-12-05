<template>
  <div class="bg-gray-50 min-h-screen p-6" id="books">
    <div class="container mx-auto max-w-7xl">
      
      <!-- Tiêu đề trang -->
      <div class="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <h1 class="text-3xl font-bold text-gray-800 border-l-4 border-blue-600 pl-4">
          Quản Lý Sách
        </h1>
        <button @click="loadBooks" class="text-blue-600 hover:text-blue-800 flex items-center gap-2 font-medium text-base">
          <i class="fas fa-sync-alt" :class="{'animate-spin': loading}"></i> Làm mới dữ liệu
        </button>
      </div>

      <!-- Form Thêm / Sửa Sách -->
      <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-8">
        <h3 class="text-lg font-bold text-gray-700 mb-4 flex items-center gap-2">
          <i class="fas" :class="editingId ? 'fa-edit text-orange-500' : 'fa-plus-circle text-blue-500'"></i> 
          {{ editingId ? 'Cập Nhật Thông Tin Sách' : 'Thêm Sách Mới' }}
        </h3>
        
        <form @submit.prevent="saveBook" class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Mã sách</label>
            <input v-model="form.code" type="text" :disabled="editingId" class="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-gray-100 text-base" required placeholder="VD: S01">
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Tên sách</label>
            <input v-model="form.title" type="text" class="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-base" required placeholder="Nhập tên sách...">
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Tác giả</label>
            <input v-model="form.author" type="text" class="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-base" placeholder="Tên tác giả...">
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Đơn giá (VNĐ)</label>
            <input v-model.number="form.price" type="number" min="0" class="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-base" required>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Số lượng tồn kho</label>
            <input v-model.number="form.qty" type="number" min="0" class="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-base" required>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Nhà xuất bản</label>
            <select v-model="form.publisherId" class="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-base" required>
              <option value="">-- Chọn NXB --</option>
              <option v-for="pub in publishers" :key="pub._id" :value="pub._id">{{ pub.name }}</option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Năm xuất bản</label>
            <input v-model="form.yearOfPublication" type="number" class="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-base" placeholder="VD: 2024">
          </div>

          <div class="md:col-span-3">
            <label class="block text-sm font-medium text-gray-700 mb-1">Tóm tắt nội dung sách</label>
            <textarea v-model="form.description" rows="4" class="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-base" placeholder="Nhập phần tóm tắt nội dung sách để hiển thị ở trang chi tiết..."></textarea>
          </div>

          <div class="md:col-span-2">
            <label class="block text-sm font-medium text-gray-700 mb-1">Ảnh bìa sách</label>
            <div class="flex items-center gap-4">
              <input type="file" ref="fileInput" @change="onFileChange" accept="image/*" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-base">
              <button v-if="selectedFile || form.image" type="button" @click="clearImage" class="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-base hover:bg-gray-300">Xóa ảnh</button>
            </div>
            <div v-if="previewUrl || form.image" class="mt-2">
              <img :src="previewUrl || form.image" alt="Preview" class="h-20 w-20 object-cover rounded border">
            </div>
          </div>

          <div class="md:col-span-3 flex justify-end gap-3 mt-4">
            <button v-if="editingId" type="button" @click="cancelEdit" class="px-5 py-2.5 bg-gray-300 text-gray-700 rounded-lg font-medium text-base hover:bg-gray-400 transition">Hủy</button>
            <button type="submit" class="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-medium text-base hover:bg-blue-700 transition shadow-lg shadow-blue-500/30 flex items-center gap-2" :disabled="loading">
              <span v-if="loading" class="animate-spin border-2 border-white border-t-transparent rounded-full w-4 h-4"></span>
              {{ editingId ? 'Lưu Thay Đổi' : 'Thêm Sách' }}
            </button>
          </div>
        </form>
      </div>

      <!-- Bảng danh sách sách -->
      <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div class="p-5 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-center gap-4 bg-gray-50/50">
          <div class="text-base font-medium text-gray-600">Tổng số: <span class="font-bold text-blue-600">{{ filteredBooks.length }}</span> đầu sách</div>
          <div class="relative w-full sm:w-80">
            <input v-model="q" @input="handleSearch" type="text" placeholder="Tìm theo tên, mã, tác giả, NXB..." class="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-base">
            <span class="absolute left-3 top-3 text-gray-400">🔍</span>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-gray-50 text-gray-700 text-sm uppercase tracking-wider">
                <th class="px-6 py-4 font-bold">Ảnh</th>
                <th class="px-6 py-4 font-bold">Mã / Tên Sách</th>
                <th class="px-6 py-4 font-bold">Tác Giả</th>
                <th class="px-6 py-4 font-bold">NXB</th>
                <th class="px-6 py-4 font-bold text-center">Đơn Giá</th>
                <th class="px-6 py-4 font-bold text-center">Tồn Kho</th>
                <th class="px-6 py-4 font-bold text-right">Hành Động</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              <tr v-if="loading && books.length === 0">
                <td colspan="7" class="px-6 py-8 text-center text-gray-500 text-base">Đang tải dữ liệu...</td>
              </tr>
              <tr v-else-if="pagedBooks.length === 0">
                <td colspan="7" class="px-6 py-8 text-center text-gray-500 italic text-base">Không tìm thấy đầu sách nào phù hợp.</td>
              </tr>
              <tr v-for="b in pagedBooks" :key="b._id" class="hover:bg-blue-50/30 transition duration-150">
                <td class="px-6 py-4">
                  <img :src="b.image || 'https://via.placeholder.com/150x200?text=No+Image'" class="w-14 h-20 object-cover rounded border" alt="Book cover">
                </td>
                <td class="px-6 py-4">
                  <div class="font-bold text-gray-900 text-base">{{ b.title || b.tensach }}</div>
                  <div class="text-sm text-gray-500 font-mono mt-0.5">Mã: {{ b.code || b._id }}</div>
                </td>
                <td class="px-6 py-4 text-base text-gray-800">{{ b.author || b.tacgia || '---' }}</td>
                <td class="px-6 py-4 text-base text-gray-700">{{ nameOfPublisher(b.publisherId) }}</td>
                <td class="px-6 py-4 text-center font-bold text-blue-600 text-base">{{ formatVnd(b.price || b.dongia) }}</td>
                <td class="px-6 py-4 text-center">
                  <!-- Đã ưu tiên hiển thị soquyen trước qty để khớp với trang chủ -->
                  <span style="display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 14px; font-weight: 700; white-space: nowrap;" :class="(b.soquyen ?? b.qty ?? 0) > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'">
                    {{ b.soquyen ?? b.qty ?? 0 }} quyển
                  </span>
                </td>
                <td class="px-6 py-4 text-right space-x-2">
                  <button v-if="isAdmin" @click="startEdit(b)" class="bg-yellow-50 hover:bg-yellow-100 text-yellow-700 border border-yellow-300 px-3.5 py-2 rounded-lg text-sm font-semibold transition shadow-sm">Sửa</button>
                  <button v-if="isAdmin" @click="removeBook(b._id)" class="bg-red-50 hover:bg-red-100 text-red-700 border border-red-300 px-3.5 py-2 rounded-lg text-sm font-semibold transition shadow-sm">Xóa</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Phân trang -->
        <div class="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-between items-center">
          <span class="text-base text-gray-700">Trang {{ page }} / {{ totalPages }}</span>
          <div class="flex gap-2">
            <button @click="go(page - 1)" :disabled="page === 1" class="px-4 py-1.5 border rounded-lg bg-white hover:bg-gray-100 disabled:opacity-50 text-base font-medium text-gray-700">Trước</button>
            <button @click="go(page + 1)" :disabled="page >= totalPages" class="px-4 py-1.5 border rounded-lg bg-white hover:bg-gray-100 disabled:opacity-50 text-base font-medium text-gray-700">Sau</button>
          </div>
        </div>

      </div>
    </div>
  </div>
</template>

<script setup>
import { RouterLink } from "vue-router";
import { ref, reactive, onMounted, computed, nextTick } from "vue";
import * as Books from "@/api/books.api";
import { listPublishers } from "@/api/publishers.api";
import { uploadBookImage } from "@/api/uploads.api";
import { useAuthStore } from "@/stores/auth.store";
import Swal from 'sweetalert2'; 

// --- STATE ---
const authStore = useAuthStore();
const isAdmin = computed(() => authStore.user?.role === "admin");
const page = ref(1);
const limit = ref(12);
const q = ref("");
const selectedFile = ref(null);
const previewUrl = ref("");
const fileInput = ref(null);

const books = ref([]);
const publishers = ref([]);
const loading = ref(false);
const editingId = ref(null);

const form = reactive({
  code: "",
  title: "",
  author: "",
  price: 0,
  qty: 0,
  publisherId: "",
  language: "vi",
  yearOfPublication: "",
  description: "",
  image: ""
});

// --- HELPER FUNCTIONS ---
const updateIcons = () => {
    nextTick(() => { 
        if (window.feather) {
            try {
                window.feather.replace();
            } catch (e) {}
        } 
    });
};

function onFileChange(e) {
  const file = e.target.files?.[0];
  selectedFile.value = file || null;
  previewUrl.value = file ? URL.createObjectURL(file) : "";
}

function clearImage() {
  selectedFile.value = null;
  previewUrl.value = "";
  form.image = ""; 
  if (fileInput.value) fileInput.value.value = "";
}

function formatVnd(n) {
  if (n == null) return "-";
  try { return Number(n).toLocaleString("vi-VN") + " ₫"; } catch { return n; }
}

const publishersById = computed(() =>
  Object.fromEntries((publishers.value || []).map(p => [p._id, p.name]))
);

function nameOfPublisher(id) {
  return publishersById.value?.[id] || "—";
}

// --- API LOAD ---
async function loadBooks() {
  loading.value = true;
  try {
    const { data } = await Books.listBooks();
    books.value = Array.isArray(data) ? data : [];
  } catch (e) {
    Swal.fire('Lỗi', 'Không tải được danh sách sách', 'error');
  } finally {
    loading.value = false;
    updateIcons();
  }
}

async function loadPublishers() {
  try {
    const { data } = await listPublishers();
    publishers.value = Array.isArray(data) ? data : (data?.items || []);
  } catch { publishers.value = []; }
}

// --- FILTER & PAGINATION ---
const filteredBooks = computed(() => {
  if (!q.value) return books.value;
  const kw = q.value.toLowerCase();
  return (books.value || []).filter(b =>
    (b.title || b.tensach || "").toLowerCase().includes(kw) ||
    (b.code || "").toLowerCase().includes(kw) ||
    (b.author || b.tacgia || "").toLowerCase().includes(kw) ||
    nameOfPublisher(b.publisherId).toLowerCase().includes(kw)
  );
});

const totalPages = computed(() =>
  Math.max(1, Math.ceil(filteredBooks.value.length / limit.value))
);

const pagedBooks = computed(() => {
  const start = (page.value - 1) * limit.value;
  return filteredBooks.value.slice(start, start + limit.value);
});

function go(p) {
  if (p < 1 || p > totalPages.value) return;
  page.value = p;
  updateIcons();
}

function handleSearch() {
  page.value = 1;
}

// --- ACTIONS (THÊM / SỬA / XÓA) ---
function resetForm() {
  Object.assign(form, { code: "", title: "", author: "", price: 0, qty: 0, publisherId: "", language: "vi", yearOfPublication: "", description: "", image: "" });
  clearImage();
}

function startEdit(b) {
  editingId.value = b._id;
  Object.assign(form, {
    code: b.code || "", 
    title: b.title || b.tensach || "", 
    author: b.author || b.tacgia || "",
    price: b.price || b.dongia || 0, 
    qty: b.soquyen ?? b.qty ?? 0, // Ưu tiên nhận số lượng từ soquyen
    publisherId: b.publisherId || "", 
    language: b.language ?? "vi",
    yearOfPublication: b.yearOfPublication || "",
    description: b.description || b.tomtat || "",
    image: b.image || ""
  });
  selectedFile.value = null;
  previewUrl.value = "";
  
  document.getElementById('books')?.scrollIntoView({ behavior: 'smooth' });
}

function cancelEdit() {
  editingId.value = null;
  resetForm();
}

async function saveBook() {
  loading.value = true;
  try {
    if (selectedFile.value) {
      const up = await uploadBookImage(selectedFile.value);
      form.image = up?.data?.url || form.image;
    }

    const payload = { ...form };

    if (!editingId.value) {
      await Books.createBook(payload);
      Swal.fire({
          icon: 'success',
          title: 'Thành công',
          text: 'Thêm sách mới thành công!',
          timer: 2000,
          showConfirmButton: false
      });
    } else {
      const { code, ...patch } = payload;
      await Books.updateBook(editingId.value, patch);
      Swal.fire({
          icon: 'success',
          title: 'Thành công',
          text: 'Cập nhật sách thành công!',
          timer: 2000,
          showConfirmButton: false
      });
      editingId.value = null;
    }

    await loadBooks();
    resetForm();
  } catch (e) {
    const msg = e?.response?.data?.message || "Có lỗi xảy ra";
    Swal.fire({
        icon: 'error',
        title: 'Thất bại',
        text: msg
    });
  } finally {
    loading.value = false;
  }
}

async function removeBook(id) {
  const result = await Swal.fire({
      title: 'Bạn chắc chắn?',
      text: "Hành động này không thể hoàn tác!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Xóa ngay',
      cancelButtonText: 'Hủy'
  });

  if (!result.isConfirmed) return;

  loading.value = true;
  try {
    await Books.deleteBook(id);
    await loadBooks();
    
    Swal.fire(
      'Đã xóa!',
      'Sách đã được xóa khỏi hệ thống.',
      'success'
    );
  } catch (e) {
    Swal.fire(
      'Lỗi!',
      e?.response?.data?.message || 'Xóa sách thất bại',
      'error'
    );
  } finally {
    loading.value = false;
  }
}

// --- LIFECYCLE ---
onMounted(async () => {
  await Promise.all([loadPublishers(), loadBooks()]);
  updateIcons();
});
</script>