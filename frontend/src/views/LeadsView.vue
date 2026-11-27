<script setup>
import { ref, onMounted, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useLeadsStore } from '@/stores/leads.js'
import LeadFormModal from '@/components/leads/LeadFormModal.vue'
import LeadImportModal from '@/components/leads/LeadImportModal.vue'

const leadsStore = useLeadsStore()

const search = ref('')
const statusFilter = ref('')
const priorityFilter = ref('')
const showNewModal = ref(false)
const showImportModal = ref(false)

const STATUS_LABELS = {
  new: { label: 'Nuevo', cls: 'badge-blue' },
  researching: { label: 'Investigando', cls: 'badge-purple' },
  research_done: { label: 'Investigado', cls: 'badge-purple' },
  message_pending: { label: 'Por aprobar', cls: 'badge-yellow' },
  message_approved: { label: 'Aprobado', cls: 'badge-green' },
  sent: { label: 'Enviado', cls: 'badge-green' },
  archived: { label: 'Archivado', cls: 'badge-gray' },
}

const PRIORITY_LABELS = {
  low: { label: 'Baja', cls: 'badge-gray' },
  medium: { label: 'Media', cls: 'badge-blue' },
  high: { label: 'Alta', cls: 'badge-red' },
}

function loadLeads() {
  leadsStore.fetchLeads({
    search: search.value || undefined,
    status: statusFilter.value || undefined,
    priority: priorityFilter.value || undefined,
  })
}

let searchTimer = null
watch(search, () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    leadsStore.page = 1
    loadLeads()
  }, 300)
})

watch([statusFilter, priorityFilter], () => {
  leadsStore.page = 1
  loadLeads()
})

function changePage(nextPage) {
  leadsStore.page = nextPage
  loadLeads()
}

onMounted(loadLeads)
</script>

<template>
  <div>
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">Leads</h1>
        <p class="text-sm text-gray-500 mt-0.5">{{ leadsStore.total }} prospectos registrados</p>
      </div>

      <div class="flex items-center gap-3">
        <button @click="showImportModal = true" class="btn-secondary">
          Importar CSV
        </button>
        <button @click="showNewModal = true" class="btn-primary">
          + Nuevo Lead
        </button>
      </div>
    </div>

    <!-- Filtros -->
    <div class="card p-4 mb-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
      <input
        v-model="search"
        type="search"
        class="input"
        placeholder="Buscar por nombre o email…"
      />

      <select v-model="statusFilter" class="input">
        <option value="">Todos los estados</option>
        <option v-for="(info, key) in STATUS_LABELS" :key="key" :value="key">
          {{ info.label }}
        </option>
      </select>

      <select v-model="priorityFilter" class="input">
        <option value="">Todas las prioridades</option>
        <option value="high">Alta</option>
        <option value="medium">Media</option>
        <option value="low">Baja</option>
      </select>
    </div>

    <!-- Tabla -->
    <div class="card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-sm text-left">
          <thead class="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500">
            <tr>
              <th class="px-5 py-3">Prospecto</th>
              <th class="px-5 py-3">Empresa</th>
              <th class="px-5 py-3">Teléfono</th>
              <th class="px-5 py-3">Estado</th>
              <th class="px-5 py-3">Prioridad</th>
              <th class="px-5 py-3">Origen</th>
              <th class="px-5 py-3 text-right">Acciones</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-gray-200">
            <tr v-if="leadsStore.loading">
              <td colspan="7" class="px-5 py-10 text-center text-gray-400">Cargando leads…</td>
            </tr>

            <tr v-else-if="leadsStore.leads.length === 0">
              <td colspan="7" class="px-5 py-10 text-center text-gray-400">
                No hay leads todavía. Usa <strong>+ Nuevo Lead</strong> o <strong>Importar CSV</strong>.
              </td>
            </tr>

            <tr
              v-for="lead in leadsStore.leads"
              :key="lead.id"
              class="hover:bg-gray-50 transition-colors"
            >
              <td class="px-5 py-3.5">
                <RouterLink :to="`/leads/${lead.id}`" class="font-medium text-gray-900 hover:text-brand-600">
                  {{ [lead.first_name, lead.last_name].filter(Boolean).join(' ') || 'Sin nombre' }}
                </RouterLink>
                <p class="text-xs text-gray-500">{{ lead.email }}</p>
              </td>
              <td class="px-5 py-3.5 text-gray-700">
                {{ lead.companies?.name ?? '—' }}
                <p v-if="lead.job_title" class="text-xs text-gray-400">{{ lead.job_title }}</p>
              </td>
              <td class="px-5 py-3.5 text-gray-600">{{ lead.phone ?? '—' }}</td>
              <td class="px-5 py-3.5">
                <span :class="STATUS_LABELS[lead.status]?.cls ?? 'badge-gray'">
                  {{ STATUS_LABELS[lead.status]?.label ?? lead.status }}
                </span>
              </td>
              <td class="px-5 py-3.5">
                <span :class="PRIORITY_LABELS[lead.priority]?.cls ?? 'badge-gray'">
                  {{ PRIORITY_LABELS[lead.priority]?.label ?? lead.priority }}
                </span>
              </td>
              <td class="px-5 py-3.5 text-xs text-gray-500">{{ lead.source ?? '—' }}</td>
              <td class="px-5 py-3.5 text-right">
                <RouterLink :to="`/leads/${lead.id}`" class="text-brand-600 hover:text-brand-800 font-medium text-xs">
                  Ver detalle →
                </RouterLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Paginación -->
      <div
        v-if="leadsStore.total > leadsStore.pageSize"
        class="flex items-center justify-between px-5 py-3 border-t border-gray-200 bg-gray-50 text-sm"
      >
        <span class="text-gray-500">
          Página {{ leadsStore.page }} de {{ Math.ceil(leadsStore.total / leadsStore.pageSize) }}
        </span>
        <div class="flex gap-2">
          <button
            :disabled="leadsStore.page <= 1"
            @click="changePage(leadsStore.page - 1)"
            class="btn-secondary px-3 py-1 text-xs"
          >
            Anterior
          </button>
          <button
            :disabled="leadsStore.page * leadsStore.pageSize >= leadsStore.total"
            @click="changePage(leadsStore.page + 1)"
            class="btn-secondary px-3 py-1 text-xs"
          >
            Siguiente
          </button>
        </div>
      </div>
    </div>

    <!-- Modales -->
    <LeadFormModal v-if="showNewModal" @close="showNewModal = false" />
    <LeadImportModal v-if="showImportModal" @close="showImportModal = false" />
  </div>
</template>
