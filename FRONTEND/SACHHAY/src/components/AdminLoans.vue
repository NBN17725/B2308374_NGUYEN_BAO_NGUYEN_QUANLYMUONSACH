<template>
  <div class="bg-gray-50 min-h-screen p-6">
    <div class="container mx-auto max-w-7xl">
      
      <div class="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <h1 class="text-3xl font-bold text-gray-800 border-l-4 border-blue-600 pl-4">
          Quản Lý Mượn Trả Sách
        </h1>
        <button @click="loadAll" class="text-blue-600 hover:text-blue-800 flex items-center gap-2 font-medium">
          <i class="fas fa-sync-alt" :class="{'animate-spin': loading}"></i> Làm mới dữ liệu
        </button>
      </div>

      <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-8">
        <h3 class="text-lg font-bold text-gray-700 mb-4 flex items-center gap-2">
          <i class="fas fa-plus-circle text-blue-500"></i> Tạo Phiếu Mượn Tại Quầy
        </h3>
        <!-- Thay đổi thành grid-cols-5 để bố trí cân đối thêm ô chọn ngày trả -->
        <form class="grid grid-cols-1 md:grid-cols-5 gap-4" @submit.prevent="createLoan">
          <div class="col-span-1">
            <select v-model="form.readerId" class="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none transition" required>
              <option value="">-- Chọn Đọc Giả --</option>
              <option v-for="r in readers" :key="r._id" :value="r._id">
                {{ r.fullName }} ({{ r.code || r.email }})
              </option>
            </select>
          </div>

          <div class="col-span-1">
            <select v-model="form.bookId" class="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none transition" required>
              <option value="">-- Chọn Sách --</option>
              <option v-for="b in books" :key="b._id" :value="b._id">
                {{ b.title || b.tensach }} (SL: {{ b.quantity || b.soquyen || b.qty }})
              </option>
            </select>
          </div>

          <div class="col-span-1">
            <input v-model="form.borrowDate" type="date" class="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none transition" required title="Ngày mượn">
          </div>

          <!-- 👈 Thêm ô chọn ngày trả tùy chọn -->
          <div class="col-span-1">
            <input v-model="form.dueDate" type="date" class="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none transition" title="Ngày trả (để trống sẽ tự động +14 ngày)">
          </div>

          <div class="col-span-1">
            <button type="submit" class="w-full bg-blue-600 text-white font-medium py-2.5 rounded-lg hover:bg-blue-700 transition shadow-lg shadow-blue-500/30 flex justify-center items-center gap-2" :disabled="submitting">
              <span v-if="submitting" class="animate-spin border-2 border-white border-t-transparent rounded-full w-4 h-4"></span>
              {{ submitting ? 'Đang xử lý...' : 'Tạo Phiếu Ngay' }}
            </button>
          </div>
        </form>
      </div>

      <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        
        <div class="p-5 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-center gap-4 bg-gray-50/50">
            <div class="flex items-center gap-2 w-full sm:w-auto">
                <span class="font-bold text-gray-700 whitespace-nowrap">Lọc theo:</span>
                <select v-model="filterStatus" class="border rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue-500 w-full sm:w-auto cursor-pointer">
                    <option value="">Tất cả trạng thái</option>
                    <option value="pending">⏳ Chờ duyệt</option>
                    <option value="borrowing">📘 Đang mượn</option>
                    <option value="returned">✅ Đã trả</option>
                    <option value="overdue">⚠️ Quá hạn</option>
                    <option value="lost">❌ Mất sách</option>
                </select>
            </div>

            <div class="relative w-full sm:w-72">
                <input v-model="searchQuery" type="text" placeholder="Tìm tên đọc giả hoặc sách..." 
                    class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm">
                <span class="absolute left-3 top-2.5 text-gray-400">🔍</span>
            </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-gray-50 text-gray-600 text-sm uppercase tracking-wider">
                <th class="px-6 py-4 font-semibold">Đọc Giả</th>
                <th class="px-6 py-4 font-semibold">Sách Mượn</th>
                <th class="px-6 py-4 font-semibold text-center">Thời Gian</th>
                <th class="px-6 py-4 font-semibold text-center">Trạng Thái</th>
                <th class="px-6 py-4 font-semibold text-right">Hành Động</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              <tr v-if="loading && loans.length === 0">
                 <td colspan="5" class="px-6 py-8 text-center text-gray-500">Đang tải dữ liệu...</td>
              </tr>
              <tr v-else-if="filteredLoans.length === 0">
                <td colspan="5" class="px-6 py-8 text-center text-gray-500 italic">
                    Không tìm thấy phiếu mượn nào phù hợp.
                </td>
              </tr>

              <tr v-for="loan in pagedLoans" :key="loan._id" class="hover:bg-blue-50/30 transition duration-150 group">
                <td class="px-6 py-4">
                  <div class="font-medium text-gray-900">{{ loan.readerName  || 'Không xác định' }}</div>
                  <div class="text-xs text-gray-500">{{ loan.readerId?.code || loan.readerId?.email }}</div>
                </td>

                <td class="px-6 py-4">
                  <div class="font-medium text-gray-800 line-clamp-1" :title="loan.bookTitle">
                    {{ loan.bookTitle || 'Sách đã xóa' }}
                  </div>
                </td>

                <td class="px-6 py-4 text-center text-sm text-gray-600">
                  <div>Mượn: {{ formatDate(loan.borrowDate) }}</div>
                  <div v-if="loan.status === 'returned'" class="text-green-600 text-xs font-bold mt-1">
                      Đã trả: {{ formatDate(loan.returnDate) }}
                  </div>
                  <div v-else-if="loan.status === 'lost'" class="text-red-600 text-xs font-bold mt-1">
                      Xác nhận mất: {{ formatDate(loan.lossConfirmedAt) }}
                  </div>
                  <div v-else class="text-xs text-gray-400 mt-1">Hẹn trả: {{ formatDate(loan.dueDate) }}</div>
                </td>

                <td class="px-6 py-4 text-center">
                  <span :class="getStatusBadge(loan.status).class" class="px-3 py-1 rounded-full text-xs font-bold border shadow-sm inline-block min-w-[100px]">
                    {{ getStatusBadge(loan.status).text }}
                  </span>
                </td>

                <td class="px-6 py-4 text-right space-x-2">
                    
                  <button v-if="loan.status === 'pending'" @click="updateStatus(loan._id, 'borrowing')" 
                    class="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded text-xs font-medium transition shadow-sm" title="Duyệt phiếu này">
                    ✅ Duyệt
                  </button>
                  
                  <button v-if="loan.status === 'pending'" @click="deleteLoan(loan._id)" 
                    class="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-3 py-1.5 rounded text-xs font-medium transition shadow-sm" title="Từ chối/Hủy">
                    ❌ Hủy
                  </button>

                  <button v-if="['borrowing', 'overdue'].includes(loan.status)" @click="updateStatus(loan._id, 'returned')" 
                    class="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded text-xs font-medium transition shadow-sm" title="Xác nhận trả sách">
                    ↩️ Trả sách
                  </button>

                  <button v-if="authStore.user?.role === 'admin' && ['borrowing', 'overdue'].includes(loan.status)"
                    @click="markBookLost(loan)"
                    class="bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded text-xs font-medium transition shadow-sm" title="Xác nhận sách mất/không trả">
                    ❌ Mất sách
                  </button>

                  <button v-if="['returned', 'lost'].includes(loan.status) && Number(loan.penaltyAmount) > 0"
                    @click="showPenaltyReceipt(loan)"
                    class="bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 px-3 py-1.5 rounded text-xs font-medium transition">
                    🧾 {{ loan.status === 'lost' ? 'Biên nhận bồi thường' : 'Phiếu phạt' }}
                  </button>
                  <span v-else-if="loan.status === 'returned'" class="text-gray-400 text-xs italic">Hoàn tất</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
            <button @click="currentPage--" :disabled="currentPage === 1" class="px-3 py-1 border rounded bg-white hover:bg-gray-100 disabled:opacity-50 text-sm font-medium text-gray-600">Trước</button>
            <span class="px-3 py-1 text-sm font-medium text-gray-600 flex items-center">Trang {{ currentPage }} / {{ totalPages }}</span>
            <button @click="currentPage++" :disabled="currentPage === totalPages" class="px-3 py-1 border rounded bg-white hover:bg-gray-100 disabled:opacity-50 text-sm font-medium text-gray-600">Sau</button>
        </div>

      </div>
    </div>

    <div v-if="penaltyReceipt" class="penalty-receipt-backdrop fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4">
      <section class="penalty-receipt bg-white rounded-xl shadow-2xl w-full max-w-lg p-6" role="dialog" aria-modal="true" aria-labelledby="penalty-receipt-title">
        <div class="text-center border-b border-dashed border-gray-300 pb-4 mb-4">
          <h2 id="penalty-receipt-title" class="text-xl font-bold text-gray-900">
            {{ penaltyReceipt.type === 'lost' ? 'BIÊN NHẬN MẤT SÁCH' : 'PHIẾU PHẠT TRẢ SÁCH TRỄ HẠN' }}
          </h2>
          <p class="text-sm text-gray-500 mt-1">{{ penaltyReceipt.number }}</p>
        </div>
        <dl class="space-y-2 text-sm">
          <div class="flex justify-between gap-4"><dt class="text-gray-500">Đọc giả</dt><dd class="font-medium text-right">{{ penaltyReceipt.readerName }}</dd></div>
          <div class="flex justify-between gap-4"><dt class="text-gray-500">Sách</dt><dd class="font-medium text-right">{{ penaltyReceipt.bookTitle }}</dd></div>
          <div class="flex justify-between gap-4"><dt class="text-gray-500">Hạn trả</dt><dd>{{ formatDate(penaltyReceipt.dueDate) }}</dd></div>
          <div class="flex justify-between gap-4">
            <dt class="text-gray-500">{{ penaltyReceipt.type === 'lost' ? 'Ngày xác nhận mất' : 'Ngày trả thực tế' }}</dt>
            <dd>{{ formatDate(penaltyReceipt.type === 'lost' ? penaltyReceipt.confirmedAt : penaltyReceipt.returnDate) }}</dd>
          </div>
          <div v-if="penaltyReceipt.type !== 'lost'" class="flex justify-between gap-4"><dt class="text-gray-500">Số ngày trễ</dt><dd>{{ penaltyReceipt.overdueDays }} ngày</dd></div>
          <div v-if="penaltyReceipt.type !== 'lost'" class="flex justify-between gap-4"><dt class="text-gray-500">Mức phạt</dt><dd>{{ penaltyReceipt.finePercent }}% {{ penaltyReceipt.calculationBasis === 'bookPrice' ? 'giá sách' : 'tiền cọc' }}</dd></div>
          <div v-else class="flex justify-between gap-4"><dt class="text-gray-500">Giá trị sách</dt><dd>{{ formatMoney(penaltyReceipt.bookValue) }}</dd></div>
        </dl>
        <div class="border-t border-dashed border-gray-300 mt-4 pt-4 space-y-2">
          <div class="flex justify-between font-bold text-red-600"><span>{{ penaltyReceipt.type === 'lost' ? 'Tiền bồi thường' : 'Tiền phạt' }}</span><span>{{ formatMoney(penaltyReceipt.amount) }}</span></div>
          <div class="flex justify-between text-sm"><span>Tiền cọc</span><span>{{ formatMoney(penaltyReceipt.depositAmount) }}</span></div>
          <div class="flex justify-between text-sm"><span>Cọc đã khấu trừ</span><span>{{ formatMoney(penaltyReceipt.depositApplied) }}</span></div>
          <div class="flex justify-between text-sm"><span>Hoàn lại</span><span>{{ formatMoney(penaltyReceipt.refundAmount) }}</span></div>
          <div v-if="penaltyReceipt.amountDue > 0" class="flex justify-between font-semibold text-red-600"><span>Còn phải thanh toán</span><span>{{ formatMoney(penaltyReceipt.amountDue) }}</span></div>
          <p class="text-xs text-gray-500">
            {{ penaltyReceipt.type === 'lost' ? 'Tiền cọc được dùng để bù vào giá trị sách; phần dư được hoàn lại.' : 'Tiền phạt được khấu trừ từ tiền cọc; nếu vượt cọc, phần còn thiếu cần được thanh toán.' }}
          </p>
          <p v-if="penaltyReceipt.type === 'lost'" class="text-xs text-red-600">Đọc giả nhận thêm 1 phiếu phạt.</p>
        </div>
        <div class="penalty-receipt-actions flex justify-end gap-2 mt-6">
          <button @click="penaltyReceipt = null" class="px-4 py-2 border rounded-lg text-gray-600 hover:bg-gray-50">Đóng</button>
          <button @click="printPenaltyReceipt" class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">In phiếu</button>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from "vue";
import Swal from 'sweetalert2';
import http from "@/api/http";
import { useAuthStore } from "@/stores/auth.store";
import * as Readers from "@/api/readers.api.js";
import * as Books from "@/api/books.api.js";

const authStore = useAuthStore();
const readers = ref([]);
const books = ref([]);
const loans = ref([]);
const loading = ref(false);
const submitting = ref(false);
const penaltyReceipt = ref(null);

const searchQuery = ref("");
const filterStatus = ref("");
const currentPage = ref(1);
const itemsPerPage = 8;

const form = reactive({
  readerId: "",
  bookId: "",
  borrowDate: (() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  })(),
  dueDate: ""
});

const formatDate = (dateString) => {
  if (!dateString) return "--/--/--";
  const datePart = typeof dateString === "string" ? dateString.slice(0, 10) : dateString;
  const date = new Date(`${datePart}T00:00:00`);
  return Number.isNaN(date.getTime()) ? "--/--/--" : date.toLocaleDateString("vi-VN");
};

const formatMoney = (amount) => `${Number(amount || 0).toLocaleString("vi-VN")} đ`;

const showPenaltyReceipt = (loan, returnedLoan = loan) => {
    const type = returnedLoan.status === "lost" || loan.status === "lost" ? "lost" : "late";
    const slip = type === "lost"
      ? returnedLoan.lossSlip || loan.lossSlip || returnedLoan.penaltySlip || loan.penaltySlip || {}
      : returnedLoan.penaltySlip || loan.penaltySlip || {};
    penaltyReceipt.value = {
        type,
        number: slip.number || `${type === "lost" ? "MS" : "PP"}-${loan._id}`,
        readerName: loan.readerName || "Không xác định",
        bookTitle: loan.bookTitle || "Sách đã xóa",
        dueDate: loan.dueDate || returnedLoan.dueDate,
        returnDate: returnedLoan.returnDate || returnedLoan.NGAYTRA || loan.returnDate,
        confirmedAt: slip.confirmedAt || returnedLoan.lossConfirmedAt || loan.lossConfirmedAt,
        overdueDays: slip.overdueDays ?? returnedLoan.lateDays ?? loan.lateDays ?? 0,
        finePercent: slip.finePercent ?? 10,
        calculationBasis: slip.calculationBasis || "deposit",
        amount: slip.amount ?? returnedLoan.penaltyAmount ?? loan.penaltyAmount ?? 0,
        bookValue: slip.bookValue ?? returnedLoan.bookValue ?? loan.bookPrice ?? 0,
        depositAmount: slip.depositAmount ?? returnedLoan.depositAmount ?? loan.depositAmount ?? 50000,
        depositApplied: slip.depositApplied ?? returnedLoan.depositApplied ?? 0,
        refundAmount: slip.refundAmount ?? returnedLoan.refundAmount ?? loan.refundAmount ?? 0,
        amountDue: slip.amountDue ?? returnedLoan.amountDue ?? 0,
    };
};

const printPenaltyReceipt = () => window.print();

const getStatusBadge = (status) => {
    switch(status) {
        case 'pending': return { text: '⏳ Chờ duyệt', class: 'bg-yellow-100 text-yellow-700 border-yellow-200' };
        case 'borrowing': return { text: '📘 Đang mượn', class: 'bg-blue-100 text-blue-700 border-blue-200' };
        case 'returned': return { text: '✅ Đã trả', class: 'bg-green-100 text-green-700 border-green-200' };
        case 'overdue': return { text: '⚠️ Quá hạn', class: 'bg-red-100 text-red-700 border-red-200' };
        case 'lost': return { text: '❌ Mất sách', class: 'bg-red-100 text-red-700 border-red-200' };
        case 'cancel': return { text: '❌ Đã hủy', class: 'bg-gray-100 text-gray-600 border-gray-200' };
        default: return { text: 'Không rõ', class: 'bg-gray-100' };
    }
};

const loadAll = async () => {
  loading.value = true;
  try {
    const [loansRes, readersRes, booksRes] = await Promise.all([
        http.get('/loans'),
        Readers.listReaders(),
        Books.listBooks()
    ]);

    loans.value = loansRes.data || [];
    readers.value = readersRes.data || [];
    books.value = booksRes.data || [];

  } catch (error) {
    console.error(error);
    Swal.fire("Lỗi", "Không thể tải dữ liệu từ server", "error");
  } finally {
    loading.value = false;
  }
};

const createLoan = async () => {
    submitting.value = true;
    try {
        const payload = {
            readerId: form.readerId,
            bookId: form.bookId,
            borrowDate: form.borrowDate,
            dueDate: form.dueDate || null
        };

        await http.post('/loans', payload);
        
        Swal.fire({ icon: 'success', title: 'Thành công', text: 'Đã tạo phiếu mượn mới!', timer: 1500, showConfirmButton: false });
        await loadAll();
        
        // Reset form
        form.readerId = "";
        form.bookId = "";
        form.dueDate = "";
    } catch (error) {
        Swal.fire("Lỗi", error.response?.data?.message || "Tạo phiếu thất bại", "error");
    } finally {
        submitting.value = false;
    }
};

const updateStatus = async (id, newStatus) => {
    const actionText = newStatus === 'borrowing' ? 'duyệt phiếu mượn này' : 'xác nhận trả sách';
    
    const result = await Swal.fire({
        title: 'Xác nhận?',
        text: `Bạn có chắc muốn ${actionText}?`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Đồng ý',
        cancelButtonText: 'Hủy'
    });

    if (!result.isConfirmed) return;

    try {
        if (newStatus === "returned") {
            const loan = loans.value.find((item) => item._id === id) || {};
            const { data: returnedLoan } = await http.patch(`/loans/${id}/return`);
            await loadAll();
            if (Number(returnedLoan.penaltyAmount) > 0) {
                showPenaltyReceipt(loan, returnedLoan);
                return;
            }
            Swal.fire("Đã nhận sách", "Không phát sinh tiền phạt trễ hạn.", "success");
        } else {
            await http.put(`/loans/${id}`, { status: newStatus });
            Swal.fire("Thành công", "Cập nhật trạng thái thành công!", "success");
            await loadAll();
        }
    } catch (error) {
        console.error(error);
        Swal.fire("Lỗi", "Không thể cập nhật trạng thái.", "error");
    }
};

const markBookLost = async (loan) => {
    const result = await Swal.fire({
        title: "Xác nhận sách mất/không trả?",
        text: `Giá trị bồi thường là ${formatMoney(loan.bookPrice)}. Tiền cọc ${formatMoney(loan.depositAmount)} được trừ vào khoản này; phần thiếu sẽ phải thanh toán hoặc phần dư được hoàn lại. Sách không được cộng lại vào kho.`,
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#dc2626",
        confirmButtonText: "Xác nhận mất sách",
        cancelButtonText: "Hủy",
    });
    if (!result.isConfirmed) return;

    try {
        const { data: lostLoan } = await http.patch(`/loans/${loan._id}/lost`);
        await loadAll();
        showPenaltyReceipt(loan, lostLoan);
    } catch (error) {
        Swal.fire(
            "Không thể xác nhận",
            error.response?.data?.message || "Xác nhận mất sách thất bại",
            "error"
        );
    }
};

const deleteLoan = async (id) => {
    const result = await Swal.fire({
        title: 'Hủy phiếu mượn?',
        text: "Hành động này sẽ xóa phiếu khỏi hệ thống!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        confirmButtonText: 'Xóa ngay'
    });

    if (result.isConfirmed) {
        try {
            await http.delete(`/loans/${id}`);
            loans.value = loans.value.filter(l => l._id !== id);
            Swal.fire("Đã xóa", "Phiếu mượn đã bị hủy.", "success");
        } catch (error) {
            Swal.fire("Lỗi", "Không thể xóa phiếu này", "error");
        }
    }
};

const filteredLoans = computed(() => {
    let result = loans.value;

    if (filterStatus.value) {
        result = result.filter(l => l.status === filterStatus.value);
    }

    if (searchQuery.value) {
        const q = searchQuery.value.toLowerCase();
        result = result.filter(l => 
            (l.readerName || "").toLowerCase().includes(q) ||
            (l.bookTitle || "").toLowerCase().includes(q)
        );
    }

    return result.sort((a, b) => {
        if (a.status === 'pending' && b.status !== 'pending') return -1;
        if (a.status !== 'pending' && b.status === 'pending') return 1;
        return new Date(b.borrowDate) - new Date(a.borrowDate);
    });
});

const totalPages = computed(() => Math.ceil(filteredLoans.value.length / itemsPerPage) || 1);

const pagedLoans = computed(() => {
    const start = (currentPage.value - 1) * itemsPerPage;
    return filteredLoans.value.slice(start, start + itemsPerPage);
});

onMounted(loadAll);
</script>

<style>
@media print {
  body * {
    visibility: hidden !important;
  }

  .penalty-receipt-backdrop,
  .penalty-receipt-backdrop * {
    visibility: visible !important;
  }

  .penalty-receipt-backdrop {
    position: absolute !important;
    inset: 0 !important;
    background: white !important;
    padding: 0 !important;
  }

  .penalty-receipt {
    position: absolute !important;
    inset: 0 auto auto 0 !important;
    width: 100% !important;
    max-width: none !important;
    box-shadow: none !important;
    border-radius: 0 !important;
  }

  .penalty-receipt-actions {
    display: none !important;
  }
}
</style>