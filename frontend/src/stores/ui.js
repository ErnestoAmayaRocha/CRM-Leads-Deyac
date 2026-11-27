import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUiStore = defineStore('ui', () => {
  const sidebarOpen = ref(true)
  const toasts = ref([])

  function toggleSidebar() {
    sidebarOpen.value = !sidebarOpen.value
  }

  function addToast({ type = 'info', message, duration = 4000 }) {
    const id = crypto.randomUUID()
    toasts.value.push({ id, type, message })
    setTimeout(() => removeToast(id), duration)
  }

  function removeToast(id) {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  function toast(message, type = 'info') {
    addToast({ type, message })
  }

  function success(message) { toast(message, 'success') }
  function error(message)   { toast(message, 'error') }
  function warning(message) { toast(message, 'warning') }

  return { sidebarOpen, toasts, toggleSidebar, addToast, removeToast, toast, success, error, warning }
})
