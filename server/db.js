import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))

/**
 * Where the SQLite file lives.
 * Set DATABASE_PATH when deploying (e.g. to a mounted volume) so the data
 * survives a redeploy instead of being written inside the container image.
 */
export const DB_PATH =
  process.env.DATABASE_PATH ?? path.join(here, '..', 'data', 'notes.db')

mkdirSync(path.dirname(DB_PATH), { recursive: true })

const db = new Database(DB_PATH)

// WAL keeps reads fast while a write is in flight; it is the sane default
// for a small always-on web app.
db.pragma('journal_mode = WAL')

db.exec(`
  CREATE TABLE IF NOT EXISTS notes (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title      TEXT NOT NULL,
    content    TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_notes_updated_at ON notes (updated_at DESC);
`)

/* ------------------------------------------------------------------ */
/* Prepared statements — compiled once, reused on every request.       */
/* ------------------------------------------------------------------ */

const selectAll = db.prepare(
  'SELECT * FROM notes ORDER BY updated_at DESC, id DESC'
)

const selectSearch = db.prepare(`
  SELECT * FROM notes
  WHERE title   LIKE @term ESCAPE '\\'
     OR content LIKE @term ESCAPE '\\'
  ORDER BY updated_at DESC, id DESC
`)

const selectById = db.prepare('SELECT * FROM notes WHERE id = ?')

const insertNote = db.prepare(`
  INSERT INTO notes (title, content, created_at, updated_at)
  VALUES (@title, @content, @createdAt, @updatedAt)
`)

const updateNoteStmt = db.prepare(`
  UPDATE notes
     SET title = @title, content = @content, updated_at = @updatedAt
   WHERE id = @id
`)

const deleteNoteStmt = db.prepare('DELETE FROM notes WHERE id = ?')

/* ------------------------------------------------------------------ */

const now = () => new Date().toISOString()

/** DB row (snake_case) -> API shape (camelCase). */
function toNote(row) {
  if (!row) return null
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

/**
 * Turn a user query into a safe LIKE pattern.
 * `\`, `%` and `_` are escaped so searching for "50%" does not act as a
 * wildcard.
 */
function toLikePattern(query) {
  return `%${query.replace(/[\\%_]/g, (char) => `\\${char}`)}%`
}

export function listNotes({ q = '' } = {}) {
  const term = q.trim()
  const rows = term
    ? selectSearch.all({ term: toLikePattern(term) })
    : selectAll.all()
  return rows.map(toNote)
}

export function getNote(id) {
  return toNote(selectById.get(id))
}

export function createNote({ title, content = '' }) {
  const timestamp = now()
  const result = insertNote.run({
    title,
    content,
    createdAt: timestamp,
    updatedAt: timestamp,
  })
  return getNote(Number(result.lastInsertRowid))
}

export function updateNote(id, { title, content }) {
  if (!getNote(id)) return null
  updateNoteStmt.run({ id, title, content, updatedAt: now() })
  return getNote(id)
}

export function deleteNote(id) {
  return deleteNoteStmt.run(id).changes > 0
}

export default db
