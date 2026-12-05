<template>
  <div class="mx-auto max-w-6xl space-y-6">
    <header>
      <h1 class="text-2xl font-bold text-gray-800">Thống kê lượt mượn sách</h1>
      <p class="mt-1 text-sm text-gray-500">Số lượt mượn đã được duyệt trong toàn bộ lịch sử</p>
    </header>

    <section class="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p class="text-sm text-gray-500">Tổng lượt mượn đã duyệt</p>
          <p class="text-3xl font-bold text-blue-700">{{ totalLoans }}</p>
        </div>
        <p v-if="auth.user" class="text-sm text-gray-500">
          Xin chào, <b>{{ auth.user?.fullName || auth.user?.name || auth.user?.username || auth.user?.code || "bạn" }}</b>
        </p>
      </div>

      <p v-if="loading" class="py-12 text-center text-gray-500">Đang tải thống kê...</p>
      <p v-else-if="errorMessage" class="rounded-lg bg-red-50 p-4 text-sm text-red-700">{{ errorMessage }}</p>
      <div v-else-if="weeklyStats.length" class="overflow-x-auto pb-2">
        <div class="flex min-w-max items-end gap-3">
          <div v-for="week in weeklyStats" :key="week.weekStart" class="flex w-20 flex-col items-center">
            <span class="mb-2 text-sm font-semibold text-gray-700">{{ week.count }}</span>
            <div class="flex h-40 w-full items-end justify-center rounded-t bg-blue-50">
              <div
                class="w-2/3 max-w-10 rounded-t bg-blue-600 transition-all"
                :style="{ height: `${barHeight(week.count)}%` }"
                :title="`${week.count} lượt mượn`"
              ></div>
            </div>
            <span class="mt-2 text-center text-xs text-gray-500">{{ formatWeek(week) }}</span>
          </div>
        </div>
      </div>
      <p v-else class="py-8 text-center text-sm text-gray-500">Chưa có lượt mượn đã duyệt.</p>

      <div v-if="!loading && !errorMessage" class="mt-8 border-t border-gray-100 pt-6">
        <h2 class="mb-4 text-lg font-semibold text-gray-800">Tóm tắt sách được mượn</h2>
        <div v-if="bookSummary.length" class="overflow-x-auto">
          <table class="w-full min-w-[64rem] text-left text-sm">
            <thead class="bg-gray-50 text-gray-600">
              <tr>
                <th class="px-4 py-3 font-medium">Mã sách</th>
                <th class="px-4 py-3 font-medium">Bìa</th>
                <th class="px-4 py-3 font-medium">Tên sách</th>
                <th class="px-4 py-3 font-medium">Tác giả</th>
                <th class="px-4 py-3 font-medium">Thể loại</th>
                <th class="px-4 py-3 text-right font-medium">Giá</th>
                <th class="px-4 py-3 text-right font-medium">Còn kho</th>
                <th class="px-4 py-3 text-right font-medium">Số lượt mượn</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              <tr v-for="book in bookSummary" :key="book.bookId">
                <td class="px-4 py-3 text-gray-500">{{ book.bookId }}</td>
                <td class="px-4 py-2">
                  <img v-if="book.image" :src="book.image" :alt="book.title || 'Bìa sách'" class="h-14 w-10 rounded border border-gray-200 object-cover">
                  <div v-else class="flex h-14 w-10 items-center justify-center rounded border border-gray-200 bg-gray-50 text-[9px] text-gray-400">Không ảnh</div>
                </td>
                <td class="px-4 py-3 font-medium text-gray-800">{{ book.title || "Sách đã xóa" }}</td>
                <td class="px-4 py-3 text-gray-600">{{ book.author || "—" }}</td>
                <td class="px-4 py-3 text-gray-600">{{ book.category || "—" }}</td>
                <td class="px-4 py-3 text-right text-gray-600">{{ formatMoney(book.price) }}</td>
                <td class="px-4 py-3 text-right text-gray-600">{{ book.availableQuantity ?? "—" }}</td>
                <td class="px-4 py-3 text-right font-semibold text-blue-700">{{ book.count }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="text-sm text-gray-500">Chưa có sách nào được mượn.</p>
      </div>

      <p v-if="!loading && !errorMessage" class="mt-5 text-xs text-gray-500">
        Chỉ tính phiếu đã duyệt (đang mượn, đã trả, quá hạn hoặc mất sách); không tính phiếu chờ duyệt và đã hủy.
      </p>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import http from "@/api/http";
import { useAuthStore } from "@/stores/auth.store";

const auth = useAuthStore();
const weeklyStats = ref([]);
const bookSummary = ref([]);
const loading = ref(true);
const errorMessage = ref("");
const totalLoans = computed(() => weeklyStats.value.reduce((sum, week) => sum + week.count, 0));
const maxCount = computed(() => Math.max(...weeklyStats.value.map((week) => week.count), 0));

function barHeight(count) {
  if (!maxCount.value) return 4;
  return Math.max(4, (count / maxCount.value) * 100);
}

function formatMoney(amount) {
  return Number.isFinite(Number(amount))
    ? `${Number(amount).toLocaleString("vi-VN")} đ`
    : "—";
}

function formatWeek(week) {
  const start = new Date(`${week.weekStart}T00:00:00`);
  const end = new Date(`${week.weekEnd}T00:00:00`);
  const options = { day: "2-digit", month: "2-digit", year: "2-digit" };
  return `${start.toLocaleDateString("vi-VN", options)} - ${end.toLocaleDateString("vi-VN", options)}`;
}

onMounted(async () => {
  try {
    const response = await http.get("/loans/statistics/weekly");
    weeklyStats.value = response.data.weeks || [];
    bookSummary.value = response.data.books || [];
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Không tải được thống kê. Vui lòng thử lại.";
  } finally {
    loading.value = false;
  }
});
</script>
