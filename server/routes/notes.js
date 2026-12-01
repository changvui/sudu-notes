import { Router } from 'express'
import {
  createNote,
  deleteNote,
  getNote,
  listNotes,
  updateNote,
} from '../db.js'

const router = Router()

const LIMITS = { title: 120, content: 20_000 }

const httpError = (status, message) => Object.assign(new Error(message), { status })

/** Express 5 does not coerce params, so do it explicitly. */
function parseId(raw) {
  const id = Number(raw)
  return Number.isInteger(id) && id > 0 ? id : null
}

/**
 * Validate a note payload.
 * `partial` is true for PUT bodies the client may omit fields from — the
 * pre-task uses a full replace, but keeping the flag makes the intent explicit.
 */
function validateNote(body, { partial = false } = {}) {
  const errors = {}
  const value = {}

  if (!partial || body.title !== undefined) {
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    if (!title) errors.title = 'Title is required.'
    else if (title.length > LIMITS.title)
      errors.title = `Title must be ${LIMITS.title} characters or fewer.`
    else value.title = title
  }

  if (!partial || body.content !== undefined) {
    const content = typeof body.content === 'string' ? body.content : ''
    if (content.length > LIMITS.content)
      errors.content = `Content must be ${LIMITS.content} characters or fewer.`
    else value.content = content
  }

  return { errors, value }
}

function rejectInvalid(res, errors) {
  return res.status(422).json({
    error: { message: 'Validation failed.', fields: errors },
  })
}

/* GET /api/notes?q=term ------------------------------------------------ */
router.get('/', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : ''
  if (q.length > 200) {
    throw httpError(400, 'Search term is too long.')
  }
  const notes = listNotes({ q })
  res.json({ data: notes, meta: { count: notes.length } })
})

/* GET /api/notes/:id --------------------------------------------------- */
router.get('/:id', (req, res) => {
  const id = parseId(req.params.id)
  if (!id) throw httpError(404, 'Note not found.')

  const note = getNote(id)
  if (!note) throw httpError(404, 'Note not found.')
  res.json({ data: note })
})

/* POST /api/notes ------------------------------------------------------ */
router.post('/', (req, res) => {
  const { errors, value } = validateNote(req.body ?? {})
  if (Object.keys(errors).length > 0) return rejectInvalid(res, errors)

  const note = createNote(value)
  res.status(201).json({ data: note })
})

/* PUT /api/notes/:id --------------------------------------------------- */
router.put('/:id', (req, res) => {
  const id = parseId(req.params.id)
  if (!id) throw httpError(404, 'Note not found.')

  const { errors, value } = validateNote(req.body ?? {})
  if (Object.keys(errors).length > 0) return rejectInvalid(res, errors)

  const note = updateNote(id, value)
  if (!note) throw httpError(404, 'Note not found.')
  res.json({ data: note })
})

/* DELETE /api/notes/:id ------------------------------------------------ */
router.delete('/:id', (req, res) => {
  const id = parseId(req.params.id)
  if (!id) throw httpError(404, 'Note not found.')

  if (!deleteNote(id)) throw httpError(404, 'Note not found.')
  res.status(204).end()
})

export default router
