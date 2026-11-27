/**
 * Normaliza claves de payload (ya sea del formulario en español o snake_case)
 * al formato estándar del modelo `leads` + `custom_fields`.
 */
function normalizeKey(key) {
  return String(key)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿?¡!*]/g, '')
    .replace(/[\s-]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

const KEY_MAP = {
  // Email
  email: 'email',
  correo: 'email',
  correo_electronico: 'email',
  direccion_de_correo_electronico: 'email',

  // Nombre
  first_name: 'first_name',
  nombre: 'first_name',
  last_name: 'last_name',
  apellido: 'last_name',
  apellidos: 'last_name',
  full_name: 'full_name',
  nombre_y_apellido: 'full_name',
  nombre_completo: 'full_name',

  // Teléfono
  phone: 'phone',
  telefono: 'phone',
  numero_de_contacto: 'phone',
  celular: 'phone',
  whatsapp: 'phone',

  // Empresa y puesto
  company_name: 'company_name',
  company: 'company_name',
  empresa: 'company_name',
  nombre_de_la_empresa: 'company_name',
  job_title: 'job_title',
  puesto: 'job_title',
  puesto_en_la_empresa: 'job_title',
  puestoempr: 'job_title',
  cargo: 'job_title',

  // Campos de calificación (van a custom_fields)
  ciudad: 'ciudad',
  city: 'ciudad',
  estado: 'estado',
  state: 'estado',
  mmerge3: 'estado',
  direccion: 'direccion',
  cual_es_tu_direccion: 'direccion',
  address: 'direccion',
  addressv2: 'direccion',
  inversion_mensual: 'inversion_mensual',
  cuanto_planeas_invertir_mensualmente_de_inventario: 'inversion_mensual',
  monthly_investment: 'inversion_mensual',
  mmerge10: 'inversion_mensual',
  tipo_negocio: 'tipo_negocio',
  que_tipo_de_negocio_que_tienes: 'tipo_negocio',
  que_tipo_de_negocio_tienes: 'tipo_negocio',
  business_type: 'tipo_negocio',
  mmerge28: 'tipo_negocio',

  // Nombre Shopify (FNAME)
  fname: 'full_name',

  // Metadatos opcionales
  linkedin_url: 'linkedin_url',
  source: 'source',
  form_id: 'form_id',
  priority: 'priority',
}

const CUSTOM_FIELD_KEYS = new Set([
  'ciudad',
  'estado',
  'direccion',
  'inversion_mensual',
  'tipo_negocio',
])

export function normalizeLeadPayload(raw) {
  const mapped = {}
  const customFields = { ...(raw.custom_fields ?? {}) }

  for (const [rawKey, value] of Object.entries(raw)) {
    if (rawKey === 'custom_fields' || value === undefined || value === null || value === '') {
      continue
    }
    const norm = normalizeKey(rawKey)
    const target = KEY_MAP[norm]

    if (!target) {
      customFields[norm] = value
    } else if (CUSTOM_FIELD_KEYS.has(target)) {
      customFields[target] = String(value).trim()
    } else {
      mapped[target] = typeof value === 'string' ? value.trim() : value
    }
  }

  // Separar nombre completo si no viene first_name/last_name explícito
  if (mapped.full_name && !mapped.first_name) {
    const parts = mapped.full_name.split(/\s+/)
    mapped.first_name = parts.shift() ?? ''
    mapped.last_name = parts.join(' ')
  } else if (mapped.first_name && !mapped.last_name && mapped.first_name.includes(' ')) {
    const parts = mapped.first_name.split(/\s+/)
    mapped.first_name = parts.shift() ?? ''
    mapped.last_name = parts.join(' ')
  }
  delete mapped.full_name

  return {
    ...mapped,
    custom_fields: customFields,
  }
}
