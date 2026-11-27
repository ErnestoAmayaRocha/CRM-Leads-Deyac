import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

const isSupabaseConfigured =
  Boolean(supabaseUrl && supabaseAnonKey) &&
  !supabaseUrl.includes('xxxxxxxxxxxx')

const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const session = ref(null)
  const initialized = ref(false)
  const loading = ref(false)
  const error = ref(null)

  const isAuthenticated = computed(() => !!session.value)
  const userEmail = computed(() => user.value?.email ?? '')
  const userRole = computed(() => user.value?.user_metadata?.role ?? 'viewer')
  const configMissing = computed(() => !isSupabaseConfigured)

  async function init() {
    if (initialized.value) return
    if (!supabase) {
      console.warn(
        '[CRM] Supabase no está configurado. Crea frontend/.env con VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.',
      )
      initialized.value = true
      return
    }

    try {
      const { data } = await supabase.auth.getSession()
      session.value = data.session
      user.value = data.session?.user ?? null

      // Escuchar cambios de sesión en tiempo real
      supabase.auth.onAuthStateChange((_event, newSession) => {
        session.value = newSession
        user.value = newSession?.user ?? null
      })
    } catch (e) {
      console.error('[CRM] Error inicializando sesión de Supabase:', e)
    } finally {
      initialized.value = true
    }
  }

  async function login(email, password) {
    if (!supabase) {
      const msg = 'Supabase no configurado. Configura frontend/.env antes de iniciar sesión.'
      error.value = msg
      throw new Error(msg)
    }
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
    if (supabase) {
      await supabase.auth.signOut()
    }
    session.value = null
    user.value = null
  }

  function getAccessToken() {
    return session.value?.access_token ?? null
  }

  return {
    user,
    session,
    initialized,
    loading,
    error,
    isAuthenticated,
    userEmail,
    userRole,
    configMissing,
    init,
    login,
    logout,
    getAccessToken,
  }
})
