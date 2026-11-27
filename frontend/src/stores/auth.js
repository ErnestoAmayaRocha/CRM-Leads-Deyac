import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const session = ref(null)
  const initialized = ref(false)
  const loading = ref(false)
  const error = ref(null)

  const isAuthenticated = computed(() => !!session.value)
  const userEmail = computed(() => user.value?.email ?? '')
  const userRole = computed(() => user.value?.user_metadata?.role ?? 'viewer')

  async function init() {
    if (initialized.value) return
    const { data } = await supabase.auth.getSession()
    session.value = data.session
    user.value = data.session?.user ?? null

    // Escuchar cambios de sesión en tiempo real
    supabase.auth.onAuthStateChange((_event, newSession) => {
      session.value = newSession
      user.value = newSession?.user ?? null
    })

    initialized.value = true
  }

  async function login(email, password) {
    loading.value = true
    error.value = null
    try {
      const { data, error: err } = await supabase.auth.signInWithPassword({ email, password })
      if (err) throw err
      session.value = data.session
      user.value = data.user
    } catch (e) {
      error.value = e.message
      throw e
    } finally {
      loading.value = false
    }
  }

  async function logout() {
    await supabase.auth.signOut()
    session.value = null
    user.value = null
  }

  function getAccessToken() {
    return session.value?.access_token ?? null
  }

  return { user, session, initialized, loading, error, isAuthenticated, userEmail, userRole, init, login, logout, getAccessToken }
})
