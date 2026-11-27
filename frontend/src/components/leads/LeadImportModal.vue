<script setup>
import { ref, computed } from 'vue'
import { useLeadsStore } from '@/stores/leads.js'
import { parseLeadsCsv } from '@/utils/csvParser.js'

const emit = defineEmits(['close', 'imported'])
const leadsStore = useLeadsStore()

const rawText = ref('')
const importing = ref(false)
const result = ref(null)
const error = ref('')

const parsed = computed(() => {
  if (!rawText.value.trim()) return { rows: [], invalidCount: 0, headers: [] }
  return parseLeadsCsv(rawText.value)
})

function onFileChange(event) {
  const file = event.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (e) => {
    rawText.value = String(e.target?.result ?? '')
    result.value = null
  }
  reader.readAsText(file, 'UTF-8')
}

async function runImport() {
  if (parsed.value.rows.length === 0) return
  error.value = ''
  importing.value = true
  try {
    result.value = await leadsStore.importLeads(parsed.value.rows)
    emit('imported')
  } catch (e) {
    error.value = e.message
  } finally {
    importing.value = false
  }
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
    <div class="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden">
      <div class="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <div>
          <h3 class="text-lg font-semibold text-gray-900">Importar Leads (Google Sheets / CSV)</h3>
          <p class="text-xs text-gray-500 mt-0.5">
            Sube un archivo <code>.csv</code> o pega directamente filas copiadas desde Google Sheets.
          </p>
        </div>
        <button @click="emit('close')" class="text-gray-400 hover:text-gray-600">✕</button>
      </div>

      <div class="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
        <!-- File upload -->
        <div>
          <label class="label">Archivo CSV</label>
          <input
            type="file"
            accept=".csv,.tsv,.txt"
            @change="onFileChange"
            class="block w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100"
          />
        </div>

        <!-- Paste textarea -->
        <div>
          <label class="label">O pega aquí el contenido (con encabezados en la primera fila)</label>
          <textarea
            v-model="rawText"
            rows="6"
            class="input font-mono text-xs"
            placeholder="nombre,apellido,email,telefono,empresa,cargo&#10;Carlos,López,carlos@empresa.com,+525512345678,Empresa SA,Director"
          />
        </div>

        <!-- Preview stats -->
        <div v-if="rawText.trim()" class="rounded-lg bg-gray-50 border border-gray-200 p-3 text-sm">
          <div class="flex items-center justify-between">
            <span class="font-medium text-gray-700">
              {{ parsed.rows.length }} leads válidos listos para importar
            </span>
            <span v-if="parsed.invalidCount > 0" class="text-xs text-amber-700">
              {{ parsed.invalidCount }} filas omitidas sin email válido
            </span>
          </div>

          <div v-if="parsed.rows.length > 0" class="mt-3 overflow-x-auto">
            <table class="w-full text-xs text-left">
              <thead class="text-gray-500 border-b">
                <tr>
                  <th class="py-1 pr-3">Nombre</th>
                  <th class="py-1 pr-3">Email</th>
                  <th class="py-1 pr-3">Teléfono</th>
                  <th class="py-1">Empresa</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-200">
                <tr v-for="(row, idx) in parsed.rows.slice(0, 5)" :key="idx">
                  <td class="py-1.5 pr-3">{{ row.first_name }} {{ row.last_name }}</td>
                  <td class="py-1.5 pr-3 font-medium">{{ row.email }}</td>
                  <td class="py-1.5 pr-3">{{ row.phone ?? '—' }}</td>
                  <td class="py-1.5">{{ row.company_name ?? '—' }}</td>
                </tr>
              </tbody>
            </table>
            <p v-if="parsed.rows.length > 5" class="text-xs text-gray-400 mt-2">
              … y {{ parsed.rows.length - 5 }} más.
            </p>
          </div>
        </div>

        <!-- Resultado de importación -->
        <div v-if="result" class="rounded-lg bg-green-50 border border-green-200 p-3 text-sm text-green-800">
          Importación completada: <strong>{{ result.created }}</strong> creados,
          <strong>{{ result.updated }}</strong> actualizados
          <span v-if="result.errors?.length">, <strong>{{ result.errors.length }}</strong> con error</span>.
        </div>

        <p v-if="error" class="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{{ error }}</p>

        <div class="flex justify-end gap-3 pt-2">
          <button type="button" @click="emit('close')" class="btn-secondary">
            {{ result ? 'Cerrar' : 'Cancelar' }}
          </button>
          <button
            v-if="!result"
            type="button"
            :disabled="importing || parsed.rows.length === 0"
            @click="runImport"
            class="btn-primary"
          >
            {{ importing ? 'Importando…' : `Importar ${parsed.rows.length} leads` }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
