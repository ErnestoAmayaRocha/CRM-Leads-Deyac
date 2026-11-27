import { defineStore } from 'pinia'
import { ref } from 'vue'
import { leadsService } from '@/services/leadsService.js'
import { useUiStore } from './ui.js'

export const useLeadsStore = defineStore('leads', () => {
  const leads = ref([])
  const currentLead = ref(null)
  const loading = ref(false)
  const total = ref(0)
  const page = ref(1)
  const pageSize = ref(20)

  const ui = useUiStore()

  async function fetchLeads(filters = {}) {
    loading.value = true
    try {
      const res = await leadsService.getAll({ page: page.value, pageSize: pageSize.value, ...filters })
      leads.value = res.data
      total.value = res.total
    } catch (e) {
      ui.error('Error al cargar leads: ' + e.message)
    } finally {
      loading.value = false
    }
  }

  async function fetchLead(id) {
    loading.value = true
    try {
      currentLead.value = await leadsService.getById(id)
    } catch (e) {
      ui.error('Error al cargar lead: ' + e.message)
    } finally {
      loading.value = false
    }
  }

  async function createLead(payload) {
    try {
      const res = await leadsService.create(payload)
      ui.success(res.created ? 'Lead creado correctamente' : 'Lead existente actualizado')
      await fetchLeads()
      return res
    } catch (e) {
      ui.error('Error al crear lead: ' + e.message)
      throw e
    }
  }

  async function importLeads(rows, triggerResearch = false) {
    try {
      const summary = await leadsService.importBulk(rows, triggerResearch)
      ui.success(`Importación lista: ${summary.created} creados, ${summary.updated} actualizados`)
      await fetchLeads()
      return summary
    } catch (e) {
      ui.error('Error al importar leads: ' + e.message)
      throw e
    }
  }

  async function updateLead(id, payload) {
    try {
      const updated = await leadsService.update(id, payload)
      const idx = leads.value.findIndex((l) => l.id === id)
      if (idx !== -1) leads.value[idx] = updated
      if (currentLead.value?.id === id) currentLead.value = updated
      ui.success('Lead actualizado')
      return updated
    } catch (e) {
      ui.error('Error al actualizar lead: ' + e.message)
      throw e
    }
  }

  return {
    leads,
    currentLead,
    loading,
    total,
    page,
    pageSize,
    fetchLeads,
    fetchLead,
    createLead,
    importLeads,
    updateLead,
  }
})
