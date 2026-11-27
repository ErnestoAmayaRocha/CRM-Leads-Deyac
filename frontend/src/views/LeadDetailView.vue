<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { useLeadsStore } from '@/stores/leads.js'
import { useUiStore } from '@/stores/ui.js'
import { leadsService } from '@/services/leadsService.js'

const route = useRoute()
const leadsStore = useLeadsStore()
const ui = useUiStore()

const researching = ref(false)
const lead = computed(() => leadsStore.currentLead)
const latestResearch = computed(() => lead.value?.research?.[0] ?? null)

async function triggerResearch() {
  researching.value = true
  try {
    const res = await leadsService.triggerResearch(route.params.id)
    ui.success(res.message ?? 'Investigación completada')
    await leadsStore.fetchLead(route.params.id)
  } catch (e) {
    ui.error('Error al investigar lead: ' + e.message)
  } finally {
    researching.value = false
  }
}

onMounted(() => {
  leadsStore.fetchLead(route.params.id)
})
</script>

<template>
  <div>
    <div class="mb-4">
      <RouterLink to="/leads" class="text-sm text-gray-500 hover:text-gray-900">← Volver a Leads</RouterLink>
    </div>

    <div v-if="leadsStore.loading" class="card p-8 text-center text-gray-400">
      Cargando información del lead…
    </div>

    <div v-else-if="lead" class="space-y-6">
      <div class="card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">
            {{ [lead.first_name, lead.last_name].filter(Boolean).join(' ') || lead.email }}
          </h1>
          <p class="text-sm text-gray-500 mt-1">
            {{ lead.job_title ? `${lead.job_title} · ` : '' }}{{ lead.companies?.name ?? 'Sin empresa' }}
          </p>
        </div>
        <div class="flex items-center gap-3">
          <span class="badge-blue">{{ lead.status }}</span>
          <span class="badge-gray">{{ lead.priority }}</span>
          <button @click="triggerResearch" :disabled="researching" class="btn-primary text-xs">
            {{ researching ? 'Analizando con IA…' : '✨ Investigar y generar mensaje' }}
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="card p-6 space-y-3 text-sm">
          <h2 class="font-semibold text-gray-900 text-base">Datos de contacto</h2>
          <p><span class="text-gray-500">Email:</span> {{ lead.email }}</p>
          <p><span class="text-gray-500">Teléfono:</span> {{ lead.phone ?? '—' }}</p>
          <p><span class="text-gray-500">LinkedIn:</span> {{ lead.linkedin_url ?? '—' }}</p>
          <p><span class="text-gray-500">Origen:</span> {{ lead.source ?? '—' }}</p>
        </div>

        <div class="card p-6 space-y-3 text-sm">
          <h2 class="font-semibold text-gray-900 text-base">Perfil comercial</h2>
          <p><span class="text-gray-500">Ciudad / Estado:</span> {{ [lead.custom_fields?.ciudad, lead.custom_fields?.estado].filter(Boolean).join(', ') || '—' }}</p>
          <p><span class="text-gray-500">Dirección:</span> {{ lead.custom_fields?.direccion ?? '—' }}</p>
          <p><span class="text-gray-500">Tipo de negocio:</span> {{ lead.custom_fields?.tipo_negocio ?? '—' }}</p>
          <p><span class="text-gray-500">Inversión mensual inventario:</span> {{ lead.custom_fields?.inversion_mensual ?? '—' }}</p>
        </div>
      </div>

      <!-- Investigación IA -->
      <div class="card p-6 space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="font-semibold text-gray-900 text-base">Análisis e investigación IA</h2>
          <span v-if="latestResearch" class="text-xs text-gray-400">
            {{ latestResearch.provider }} · {{ latestResearch.model_used }}
          </span>
        </div>

        <div v-if="!latestResearch" class="text-sm text-gray-400 py-4">
          Aún no hay investigación para este lead. Haz clic en <strong>Investigar y generar mensaje</strong>.
        </div>

        <div v-else class="space-y-4 text-sm">
          <p v-if="latestResearch.structured_data?.resumen_ejecutivo" class="text-gray-700 bg-gray-50 rounded-lg p-4">
            {{ latestResearch.structured_data.resumen_ejecutivo }}
          </p>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div v-if="latestResearch.structured_data?.puntos_de_dolor?.length">
              <h3 class="font-medium text-gray-800 mb-2">Puntos de dolor detectados</h3>
              <ul class="list-disc pl-5 space-y-1 text-gray-600">
                <li v-for="(item, idx) in latestResearch.structured_data.puntos_de_dolor" :key="idx">{{ item }}</li>
              </ul>
            </div>

            <div v-if="latestResearch.structured_data?.angulos_de_acercamiento?.length">
              <h3 class="font-medium text-gray-800 mb-2">Ángulos de acercamiento</h3>
              <ul class="list-disc pl-5 space-y-1 text-gray-600">
                <li v-for="(item, idx) in latestResearch.structured_data.angulos_de_acercamiento" :key="idx">{{ item }}</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <!-- Mensajes del lead -->
      <div class="card p-6 space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="font-semibold text-gray-900 text-base">Mensajes generados ({{ lead.messages?.length ?? 0 }})</h2>
          <RouterLink to="/approval" class="text-sm text-brand-600 hover:text-brand-800 font-medium">
            Ir a bandeja de aprobación →
          </RouterLink>
        </div>

        <div v-if="!lead.messages?.length" class="text-sm text-gray-400">
          No hay mensajes generados todavía.
        </div>

        <div v-else class="space-y-3">
          <div v-for="msg in lead.messages" :key="msg.id" class="border border-gray-200 rounded-lg p-4 space-y-2 text-sm">
            <div class="flex items-center justify-between">
              <span class="font-medium text-gray-900">{{ msg.subject }}</span>
              <span class="badge-yellow">{{ msg.status }}</span>
            </div>
            <p class="text-gray-600 whitespace-pre-line">{{ msg.body_edited ?? msg.body_original }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
