<script setup>
import { useUiStore } from '@/stores/ui.js'
import { TransitionGroup } from 'vue'

const ui = useUiStore()

const icons = {
  success: '✓',
  error:   '✕',
  warning: '⚠',
  info:    'ℹ',
}

const styles = {
  success: 'bg-green-50 border-green-200 text-green-800',
  error:   'bg-red-50 border-red-200 text-red-800',
  warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
  info:    'bg-blue-50 border-blue-200 text-blue-800',
}
</script>

<template>
  <div class="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-80 max-w-full px-4">
    <TransitionGroup
      name="toast"
      tag="div"
      class="flex flex-col gap-2"
    >
      <div
        v-for="toast in ui.toasts"
        :key="toast.id"
        :class="['border rounded-lg px-4 py-3 shadow-lg flex items-start gap-3 text-sm', styles[toast.type]]"
      >
        <span class="font-bold flex-shrink-0">{{ icons[toast.type] }}</span>
        <span class="flex-1">{{ toast.message }}</span>
        <button @click="ui.removeToast(toast.id)" class="opacity-60 hover:opacity-100 flex-shrink-0">✕</button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}
.toast-enter-from {
  opacity: 0;
  transform: translateX(100%);
}
.toast-leave-to {
  opacity: 0;
  transform: translateX(100%);
}
</style>
