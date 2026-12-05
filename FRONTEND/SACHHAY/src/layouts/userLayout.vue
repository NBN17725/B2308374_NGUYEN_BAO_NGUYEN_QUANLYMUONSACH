<script setup>
import { ref, onMounted, onUpdated } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth.store";
import { useCartStore } from "@/stores/cart.store";

const auth = useAuthStore();
const cartStore = useCartStore();
const router = useRouter();

// Trạng thái menu cá nhân
const isMenuOpen = ref(false);

const toggleMenu = () => {
  isMenuOpen.value = !isMenuOpen.value;
};

const closeMenu = () => {
  isMenuOpen.value = false;
};

function logout() {
  auth.logout();
  closeMenu();
  router.push({ name: "login" });
}

const updateIcons = () => {
  if (window.feather) window.feather.replace();
};

onMounted(() => updateIcons());
onUpdated(() => updateIcons());
</script>

<template>
  <div class="app-container min-h-screen flex flex-col bg-gray-50 text-gray-800">
    
    <!-- Header phong cách hiện đại, sáng sủa, lịch sự -->
    <header class="bg-white/90 backdrop-blur-md text-gray-800 p-4 shadow-sm border-b border-gray-200 sticky top-0 z-50">
       <nav class="container mx-auto flex justify-between items-center">
          
          <!-- Logo / Tên web -->
          <router-link to="/" class="font-bold text-xl flex items-center gap-2 group transition">
            <span class="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent tracking-wider font-extrabold text-2xl">
              TỦ SÁCH SỐ
            </span>
          </router-link>
          
          <div class="flex items-center gap-6">
            <router-link to="/" class="text-gray-600 hover:text-blue-600 font-medium hidden md:block transition">Trang chủ</router-link>

            <!-- Giỏ hàng / Icon -->
            <router-link to="/cart" class="relative group">
                <div class="p-2.5 hover:bg-gray-100 rounded-xl transition border border-transparent hover:border-gray-200">
                    <i data-feather="shopping-cart" class="w-5 h-5 text-gray-600 group-hover:text-blue-600 transition-colors"></i>
                </div>
                <span v-if="cartStore.totalItems > 0" class="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border border-white shadow-md">
                    {{ cartStore.totalItems }}
                </span>
            </router-link>

            <!-- Chưa đăng nhập -->
            <div v-if="!auth.user">
                <router-link to="/login" class="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-md shadow-blue-600/20 transition-all text-sm">
                    Đăng nhập
                </router-link>
            </div>

            <!-- Đã đăng nhập (Dropdown menu) -->
            <div v-else class="relative ml-2 pl-4 border-l border-gray-200">
                <button 
                    @click="toggleMenu" 
                    class="flex items-center gap-2.5 text-gray-700 hover:text-blue-600 focus:outline-none transition py-1 px-2 rounded-xl hover:bg-gray-100"
                >
                    <div class="w-8 h-8 rounded-full overflow-hidden border border-blue-200 flex items-center justify-center bg-blue-100">
                        <img v-if="auth.user?.avatar" :src="auth.user.avatar" alt="Avatar" class="w-full h-full object-cover" />
                        <span v-else class="text-blue-600 font-bold text-sm">
                            {{ (auth.user?.fullName || auth.user?.code || "B").charAt(0).toUpperCase() }}
                        </span>
                    </div>
                    <span class="font-semibold text-sm max-w-[120px] truncate">
                        {{ auth.user?.fullName || auth.user?.code || "Bạn" }}
                    </span>
                    <i data-feather="chevron-down" class="w-3.5 h-3.5 text-gray-400"></i>
                </button>

                <!-- Menu xổ xuống (Light UI) -->
                <div 
                    v-show="isMenuOpen" 
                    class="absolute right-0 mt-3 w-52 bg-white rounded-2xl shadow-xl py-2 z-50 border border-gray-100 animate-fade-in text-gray-700"
                >
                    <router-link 
                        to="/profile" 
                        @click="closeMenu"
                        class="block px-4 py-2.5 text-sm hover:bg-blue-50 hover:text-blue-600 transition flex items-center gap-2.5 font-medium"
                    >
                        <i data-feather="user" class="w-4 h-4 text-gray-400"></i>
                        Hồ sơ cá nhân
                    </router-link>
                    <router-link 
                        to="/history" 
                        @click="closeMenu"
                        class="block px-4 py-2.5 text-sm hover:bg-blue-50 hover:text-blue-600 transition flex items-center gap-2.5 font-medium"
                    >
                        <i data-feather="clock" class="w-4 h-4 text-gray-400"></i>
                        Lịch sử mượn sách
                    </router-link>
                    <div class="border-t border-gray-100 my-1.5"></div>
                    <button 
                        @click="logout" 
                        class="w-full text-left block px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition flex items-center gap-2.5 font-medium"
                    >
                        <i data-feather="log-out" class="w-4 h-4"></i>
                        Đăng xuất
                    </button>
                </div>

                <!-- Overlay đóng menu -->
                <div 
                    v-if="isMenuOpen" 
                    @click="closeMenu" 
                    class="fixed inset-0 z-40 cursor-default"
                ></div>
            </div>

          </div>
       </nav>
    </header>

    <!-- Main Content -->
    <main class="flex-grow container mx-auto p-4 md:p-6 py-8">
       <router-view /> 
    </main>

    <!-- Footer sáng sủa -->
    <footer class="bg-white text-gray-600 text-center py-8 mt-auto border-t border-gray-200 text-sm">
       <div class="container mx-auto space-y-1">
           <p class="font-semibold text-gray-800">Tủ Sách Số - Nền tảng mượn sách trực tuyến</p>
           <p>© 2026 All Rights Reserved.</p>
       </div>
    </footer>

  </div>
</template>