<script setup>
import { ref } from 'vue'
import { useLeadsStore } from '@/stores/leads.js'

const emit = defineEmits(['close', 'saved'])
const leadsStore = useLeadsStore()

const saving = ref(false)
const error = ref('')

const form = ref({
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  company_name: '',
  job_title: '',
  ciudad: '',
  estado: '',
  direccion: '',
  inversion_mensual: '',
  tipo_negocio: '',
  priority: 'medium',
  source: 'manual',
})

async function submit() {
  error.value = ''
  saving.value = true
  try {
    const custom_fields = {}
    if (form.value.ciudad) custom_fields.ciudad = form.value.ciudad
    if (form.value.estado) custom_fields.estado = form.value.estado
    if (form.value.direccion) custom_fields.direccion = form.value.direccion
    if (form.value.inversion_mensual) custom_fields.inversion_mensual = form.value.inversion_mensual
    if (form.value.tipo_negocio) custom_fields.tipo_negocio = form.value.tipo_negocio

    await leadsStore.createLead({
      first_name: form.value.first_name,
      last_name: form.value.last_name,
      email: form.value.email,
      phone: form.value.phone || null,
      company_name: form.value.company_name || null,
      job_title: form.value.job_title || null,
      priority: form.value.priority,
      source: form.value.source,
      custom_fields,
    })
    emit('saved')
    emit('close')
  } catch (e) {
    error.value = e.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
    <div class="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
      <div class="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <h3 class="text-lg font-semibold text-gray-900">Nuevo Lead</h3>
        <button @click="emit('close')" class="text-gray-400 hover:text-gray-600">✕</button>
      </div>

      <form @submit.prevent="submit" class="p-6 space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="label" for="lead-first-name">Nombre</label>
            <input id="lead-first-name" v-model="form.first_name" type="text" class="input" placeholder="Ana" />
          </div>
          <div>
            <label class="label" for="lead-last-name">Apellido</label>
            <input id="lead-last-name" v-model="form.last_name" type="text" class="input" placeholder="García" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="label" for="lead-email">Email *</label>
            <input id="lead-email" v-model="form.email" type="email" required class="input" placeholder="ana@empresa.com" />
          </div>
          <div>
            <label class="label" for="lead-phone">Teléfono / WhatsApp</label>
            <input id="lead-phone" v-model="form.phone" type="text" class="input" placeholder="+52 55 1234 5678" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="label" for="lead-company">Empresa</label>
            <input id="lead-company" v-model="form.company_name" type="text" class="input" placeholder="Empresa S.A." />
          </div>
          <div>
            <label class="label" for="lead-title">Cargo</label>
            <input id="lead-title" v-model="form.job_title" type="text" class="input" placeholder="Directora Comercial" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="label" for="lead-city">Ciudad</label>
            <input id="lead-city" v-model="form.ciudad" type="text" class="input" placeholder="Monterrey" />
          </div>
          <div>
            <label class="label" for="lead-state">Estado</label>
            <input id="lead-state" v-model="form.estado" type="text" class="input" placeholder="Nuevo León" />
          </div>
        </div>

        <div>
          <label class="label" for="lead-address">Dirección</label>
          <input id="lead-address" v-model="form.direccion" type="text" class="input" placeholder="Calle, número, colonia" />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="label" for="lead-investment">Inversión mensual de inventario</label>
            <input id="lead-investment" v-model="form.inversion_mensual" type="text" class="input" placeholder="$20,000 - $50,000 MXN" />
          </div>
          <div>
            <label class="label" for="lead-business-type">Tipo de negocio</label>
            <input id="lead-business-type" v-model="form.tipo_negocio" type="text" class="input" placeholder="Retail / Mayorista / E-commerce" />
          </div>
        </div>

        <div>
          <label class="label" for="lead-priority">Prioridad</label>
          <select id="lead-priority" v-model="form.priority" class="input">
            <option value="low">Baja</option>
            <option value="medium">Media</option>
            <option value="high">Alta</option>
          </select>
        </div>

        <p v-if="error" class="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{{ error }}</p>

        <div class="flex justify-end gap-3 pt-2">
          <button type="button" @click="emit('close')" class="btn-secondary">Cancelar</button>
          <button type="submit" :disabled="saving" class="btn-primary">
            {{ saving ? 'Guardando…' : 'Guardar Lead' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
