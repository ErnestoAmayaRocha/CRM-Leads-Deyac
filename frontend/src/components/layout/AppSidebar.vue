<script setup>
import { useRoute, RouterLink } from 'vue-router'
import { useUiStore } from '@/stores/ui.js'
import SidebarIcon from './SidebarIcon.vue'

const ui    = useUiStore()
const route = useRoute()

const navItems = [
  { name: 'Dashboard',   to: '/dashboard', icon: 'grid' },
  { name: 'Leads',       to: '/leads',     icon: 'users' },
  { name: 'Empresas',    to: '/companies', icon: 'building' },
  { name: 'Aprobación',  to: '/approval',  icon: 'check-circle', badge: true },
  { name: 'Mensajes',    to: '/messages',  icon: 'mail' },
  { name: 'Actividad',   to: '/activity',  icon: 'activity' },
  { name: 'Configuración', to: '/settings', icon: 'settings' },
]

const isActive = (item) => route.path.startsWith(item.to)
</script>

<template>
  <aside
    :class="[
      'flex flex-col bg-gray-900 text-white transition-all duration-200 flex-shrink-0',
      ui.sidebarOpen ? 'w-56' : 'w-16'
    ]"
  >
    <!-- Logo -->
    <div class="flex items-center gap-3 px-4 py-5 border-b border-gray-700">
      <div class="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center flex-shrink-0">
        <svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
            d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0" />
        </svg>
      </div>
      <span v-show="ui.sidebarOpen" class="font-bold text-sm truncate">CRM Deyac</span>
    </div>

    <!-- Nav items -->
    <nav class="flex-1 py-4 space-y-1 px-2 overflow-y-auto">
      <RouterLink
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        :class="[
          'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
          isActive(item)
            ? 'bg-brand-600 text-white'
            : 'text-gray-400 hover:bg-gray-800 hover:text-white'
        ]"
      >
        <!-- Iconos simples via text -->
        <span class="w-5 h-5 flex-shrink-0 text-center leading-5">
          <SidebarIcon :name="item.icon" />
        </span>
        <span v-show="ui.sidebarOpen" class="truncate">{{ item.name }}</span>
      </RouterLink>
    </nav>

    <!-- Footer -->
    <div v-show="ui.sidebarOpen" class="px-4 py-3 border-t border-gray-700">
      <p class="text-xs text-gray-500">v0.1.0 · Fase 0</p>
    </div>
  </aside>
</template>
