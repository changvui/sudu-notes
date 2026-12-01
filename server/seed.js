import { countNotes, createNote } from './db.js'

/**
 * Demo notes for the hosted version.
 *
 * Free hosting tiers give the container an ephemeral filesystem: the SQLite
 * file is wiped on every deploy, restart and idle spin-down. Without this,
 * every visitor would land on an empty app. Seeding only when the table is
 * empty keeps the public demo presentable, and it is off by default so a
 * local `npm run dev` still starts with a blank slate.
 *
 * Enable with SEED_ON_EMPTY=true.
 */
const DEMO_NOTES = [
  {
    title: 'Welcome to Sudu Notes',
    content:
      'A small notes app built with Vue 3, Express and SQLite.\n\nCreate, edit, search and delete notes — everything is saved to a real database, so it survives a refresh.',
  },
  {
    title: 'Interview prep — Vue 3',
    content:
      'Composition API: ref vs reactive, computed caching, watch vs watchEffect, and how props flow down while events bubble up.',
  },
  {
    title: 'Reading list',
    content:
      '1. You Don’t Know JS — Scope & Closures\n2. Refactoring UI\n3. Designing Data-Intensive Applications',
  },
  {
    title: 'Deploy checklist',
    content:
      'Build passes → env vars set → health check green → share the live URL.',
  },
]

export function seedIfEmpty() {
  if (process.env.SEED_ON_EMPTY !== 'true') return 0
  if (countNotes() > 0) return 0

  // Oldest first, so the newest note ends up at the top of the grid.
  for (const note of [...DEMO_NOTES].reverse()) {
    createNote(note)
  }

  return DEMO_NOTES.length
}

export default seedIfEmpty
