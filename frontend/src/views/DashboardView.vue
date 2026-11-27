<script setup>
// Dashboard placeholder — se completará en Fase 7
</script>

<template>
  <div>
    <h1 class="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>

    <!-- Stats cards placeholder -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      <div v-for="stat in stats" :key="stat.label" class="card p-5">
        <p class="text-sm text-gray-500 font-medium">{{ stat.label }}</p>
        <p class="text-3xl font-bold text-gray-900 mt-1">{{ stat.value }}</p>
        <p class="text-xs text-gray-400 mt-1">{{ stat.sub }}</p>
      </div>
    </div>

    <div class="card p-8 text-center text-gray-400">
      <p class="text-lg font-medium">📊 Métricas completas disponibles en Fase 7</p>
      <p class="text-sm mt-2">Por ahora puedes navegar a Leads y Aprobación.</p>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      stats: [
        { label: 'Leads totales',      value: '—', sub: 'Cargando…' },
        { label: 'Pendientes revisión', value: '—', sub: 'Mensajes por aprobar' },
        { label: 'Emails enviados',    value: '—', sub: 'Este mes' },
        { label: 'Tasa de apertura',   value: '—', sub: 'Promedio' },
      ],
    }
  },
}
</script>
