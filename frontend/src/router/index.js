import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth.js'

const routes = [
  // ── Auth ─────────────────────────────────────────
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/auth/LoginView.vue'),
    meta: { requiresAuth: false },
  },

  // ── App (layout protegido) ───────────────────────
  {
    path: '/',
    component: () => import('@/components/layout/AppShell.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: '/dashboard',
      },
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/DashboardView.vue'),
      },
      {
        path: 'leads',
        name: 'Leads',
        component: () => import('@/views/LeadsView.vue'),
      },
      {
        path: 'leads/:id',
        name: 'LeadDetail',
        component: () => import('@/views/LeadDetailView.vue'),
      },
      {
        path: 'companies',
        name: 'Companies',
        component: () => import('@/views/CompaniesView.vue'),
      },
      {
        path: 'messages',
        name: 'Messages',
        component: () => import('@/views/MessagesView.vue'),
      },
      {
        path: 'approval',
        name: 'Approval',
        component: () => import('@/views/ApprovalView.vue'),
      },
      {
        path: 'activity',
        name: 'Activity',
        component: () => import('@/views/ActivityView.vue'),
      },
      {
        path: 'settings',
        name: 'Settings',
        component: () => import('@/views/SettingsView.vue'),
      },
      {
        path: 'profile',
        name: 'Profile',
        component: () => import('@/views/auth/ProfileView.vue'),
      },
    ],
  },

  // ── Fallback ─────────────────────────────────────
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

// Guard de autenticación global
router.beforeEach(async (to) => {
  const auth = useAuthStore()

  // Inicializar sesión si aún no se ha hecho
  if (!auth.initialized) {
    await auth.init()
  }

  const requiresAuth = to.meta.requiresAuth !== false

  if (requiresAuth && !auth.isAuthenticated) {
    return { name: 'Login', query: { redirect: to.fullPath } }
  }

  if (!requiresAuth && auth.isAuthenticated) {
    return { name: 'Dashboard' }
  }
})

export default router
