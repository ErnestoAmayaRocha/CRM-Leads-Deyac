import { Router } from 'express'
import { authenticate } from '../../middleware/auth.js'
import { supabase } from '../../config/database.js'
import { z } from 'zod'

const router = Router()

const companySchema = z.object({
  name:        z.string().min(1),
  domain:      z.string().optional().nullable(),
  industry:    z.string().optional().nullable(),
  size:        z.string().optional().nullable(),
  website:     z.string().url().optional().nullable(),
  linkedin_url: z.string().url().optional().nullable(),
  description: z.string().optional().nullable(),
})

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { page = 1, pageSize = 20, search } = req.query
    const offset = (page - 1) * pageSize

    let query = supabase
      .from('companies')
      .select('*, leads(count)', { count: 'exact' })
      .order('name')
      .range(offset, offset + pageSize - 1)

    if (search) query = query.ilike('name', `%${search}%`)

    const { data, count, error } = await query
    if (error) throw error
    res.json({ data, total: count, page: Number(page), pageSize: Number(pageSize) })
  } catch (err) { next(err) }
})

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('companies')
      .select('*, leads(*)')
      .eq('id', req.params.id)
      .single()
    if (error) return res.status(404).json({ message: 'Empresa no encontrada' })
    res.json(data)
  } catch (err) { next(err) }
})

router.post('/', authenticate, async (req, res, next) => {
  try {
    const parsed = companySchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Datos inválidos', errors: parsed.error.flatten() })
    const { data, error } = await supabase.from('companies').insert(parsed.data).select().single()
    if (error) throw error
    res.status(201).json(data)
  } catch (err) { next(err) }
})

router.patch('/:id', authenticate, async (req, res, next) => {
  try {
    const parsed = companySchema.partial().safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Datos inválidos', errors: parsed.error.flatten() })
    const { data, error } = await supabase
      .from('companies')
      .update({ ...parsed.data, updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .select()
      .single()
    if (error) throw error
    res.json(data)
  } catch (err) { next(err) }
})

router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const { error } = await supabase.from('companies').delete().eq('id', req.params.id)
    if (error) throw error
    res.status(204).send()
  } catch (err) { next(err) }
})

export default router
