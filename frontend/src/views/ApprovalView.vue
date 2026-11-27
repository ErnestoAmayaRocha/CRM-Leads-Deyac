<script setup>
import { ref, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { messagesService } from '@/services/messagesService.js'
import { useUiStore } from '@/stores/ui.js'

const ui = useUiStore()
const loading = ref(false)
const messages = ref([])
const savingId = ref(null)

async function loadPending() {
  loading.value = true
  try {
    const res = await messagesService.getPendingApproval()
    messages.value = res.data ?? []
  } catch (e) {
    ui.error('Error al cargar mensajes: ' + e.message)
  } finally {
    loading.value = false
  }
}

async function saveEdits(msg) {
  savingId.value = msg.id
  try {
    await messagesService.update(msg.id, {
      subject: msg.subject,
      body_edited: msg.body_edited,
    })
    ui.success('Borrador guardado')
  } catch (e) {
    ui.error('Error al guardar cambios: ' + e.message)
  } finally {
    savingId.value = null
  }
}

async function approve(msg) {
  savingId.value = msg.id
  try {
    await messagesService.update(msg.id, {
      subject: msg.subject,
      body_edited: msg.body_edited,
    })
    const res = await messagesService.approve(msg.id)
    ui.success(res.message ?? 'Mensaje aprobado')
    messages.value = messages.value.filter((m) => m.id !== msg.id)
  } catch (e) {
    ui.error('Error al aprobar: ' + e.message)
  } finally {
    savingId.value = null
  }
}

async function reject(msg) {
  savingId.value = msg.id
  try {
    await messagesService.reject(msg.id, 'Rechazado por usuario')
    ui.warning('Mensaje rechazado')
    messages.value = messages.value.filter((m) => m.id !== msg.id)
  } catch (e) {
    ui.error('Error al rechazar: ' + e.message)
  } finally {
    savingId.value = null
  }
}

onMounted(loadPending)
</script>

<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">Aprobación de Mensajes</h1>
        <p class="text-sm text-gray-500 mt-0.5">
          Revisa, edita y aprueba los mensajes generados por la IA antes de enviarlos.
        </p>
      </div>
      <button @click="loadPending" class="btn-secondary text-sm">Actualizar</button>
    </div>

    <div v-if="loading" class="card p-8 text-center text-gray-400">
      Cargando mensajes pendientes…
    </div>

    <div v-else-if="messages.length === 0" class="card p-10 text-center text-gray-400">
      <p class="text-base font-medium text-gray-600">No hay mensajes pendientes de aprobación</p>
      <p class="text-sm mt-1">
        Entra a un lead en <RouterLink to="/leads" class="text-brand-600 hover:underline">Leads</RouterLink> y haz clic en <strong>Investigar y generar mensaje</strong>.
      </p>
    </div>

    <div v-else class="space-y-5">
      <div v-for="msg in messages" :key="msg.id" class="card p-6 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-gray-100 pb-3">
          <div>
            <RouterLink :to="`/leads/${msg.lead_id}`" class="font-semibold text-gray-900 hover:text-brand-600">
              {{ [msg.leads?.first_name, msg.leads?.last_name].filter(Boolean).join(' ') || msg.leads?.email }}
            </RouterLink>
            <p class="text-xs text-gray-500">{{ msg.leads?.email }}</p>
          </div>
          <span class="badge-yellow">Pendiente de aprobación</span>
        </div>

        <div>
          <label class="label">Asunto</label>
          <input v-model="msg.subject" type="text" class="input" />
        </div>

        <div>
          <label class="label">Mensaje</label>
          <textarea v-model="msg.body_edited" rows="7" class="input leading-relaxed" />
        </div>

        <div class="flex flex-wrap justify-end gap-3 pt-2">
          <button @click="reject(msg)" :disabled="savingId === msg.id" class="btn-danger text-sm">
            Rechazar
          </button>
          <button @click="saveEdits(msg)" :disabled="savingId === msg.id" class="btn-secondary text-sm">
            Guardar borrador
          </button>
          <button @click="approve(msg)" :disabled="savingId === msg.id" class="btn-primary text-sm">
            {{ savingId === msg.id ? 'Procesando…' : '✓ Aprobar' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
