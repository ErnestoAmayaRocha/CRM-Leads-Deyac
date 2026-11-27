const HEADER_ALIASES = {
  first_name: ['first_name', 'nombre', 'nombres', 'name', 'primer_nombre', 'nombre_y_apellido', 'nombre_completo'],
  last_name: ['last_name', 'apellido', 'apellidos', 'surname'],
  email: ['email', 'correo', 'correo_electronico', 'direccion_de_correo_electronico', 'mail', 'e-mail'],
  phone: ['phone', 'telefono', 'numero_de_contacto', 'tel', 'celular', 'whatsapp', 'movil'],
  company_name: ['company_name', 'company', 'empresa', 'nombre_de_la_empresa', 'compania', 'organizacion'],
  job_title: ['job_title', 'cargo', 'puesto', 'puesto_en_la_empresa', 'title', 'rol'],
  linkedin_url: ['linkedin_url', 'linkedin', 'perfil_linkedin'],
  source: ['source', 'origen', 'fuente'],
}

const CUSTOM_FIELD_ALIASES = {
  ciudad: ['ciudad', 'city'],
  estado: ['estado', 'state'],
  direccion: ['direccion', 'cual_es_tu_direccion', 'address'],
  inversion_mensual: [
    'inversion_mensual',
    'cuanto_planeas_invertir_mensualmente_de_inventario',
    'monthly_investment',
  ],
  tipo_negocio: [
    'tipo_negocio',
    'que_tipo_de_negocio_que_tienes',
    'que_tipo_de_negocio_tienes',
    'business_type',
  ],
}

function normalizeHeader(raw) {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿?¡!*]/g, '')
    .replace(/[\s-]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

function detectDelimiter(firstLine) {
  const counts = {
    ',': (firstLine.match(/,/g) ?? []).length,
    ';': (firstLine.match(/;/g) ?? []).length,
    '\t': (firstLine.match(/\t/g) ?? []).length,
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]
}

function splitCsvLine(line, delimiter) {
  const cells = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  cells.push(current.trim())
  return cells
}

/**
 * Parsea texto CSV/TSV (por ejemplo exportado o copiado de Google Sheets)
 * y lo mapea a objetos de lead listos para POST /api/leads/import.
 */
export function parseLeadsCsv(text) {
  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0)

  if (lines.length < 2) {
    return { rows: [], invalidCount: 0, headers: [] }
  }

  const delimiter = detectDelimiter(lines[0])
  const rawHeaders = splitCsvLine(lines[0], delimiter)
  const normalizedHeaders = rawHeaders.map(normalizeHeader)

  const columnToField = normalizedHeaders.map((h) => {
    for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
      if (aliases.includes(h)) return { kind: 'standard', key: field }
    }
    for (const [field, aliases] of Object.entries(CUSTOM_FIELD_ALIASES)) {
      if (aliases.includes(h)) return { kind: 'custom', key: field }
    }
    return null
  })

  const rows = []
  let invalidCount = 0

  for (let i = 1; i < lines.length; i++) {
    const values = splitCsvLine(lines[i], delimiter)
    const lead = { custom_fields: {} }

    values.forEach((val, idx) => {
      if (!val) return
      const mapped = columnToField[idx]
      if (mapped?.kind === 'standard') {
        lead[mapped.key] = val
      } else if (mapped?.kind === 'custom') {
        lead.custom_fields[mapped.key] = val
      } else if (rawHeaders[idx]) {
        lead.custom_fields[normalizedHeaders[idx] || rawHeaders[idx]] = val
      }
    })

    // Si vino "nombre completo" en una sola columna sin apellido, dividirlo
    if (lead.first_name && !lead.last_name && lead.first_name.includes(' ')) {
      const parts = lead.first_name.split(/\s+/)
      lead.first_name = parts.shift()
      lead.last_name = parts.join(' ')
    }

    if (!lead.email || !lead.email.includes('@')) {
      invalidCount++
      continue
    }

    if (Object.keys(lead.custom_fields).length === 0) {
      delete lead.custom_fields
    }

    rows.push(lead)
  }

  return { rows, invalidCount, headers: rawHeaders }
}
