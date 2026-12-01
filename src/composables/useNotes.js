import { ref } from 'vue'
import * as notesApi from '@/api/notes'

/**
 * Owns the list of notes and every call to the REST API.
 * Kept out of the components so the UI stays about presentation only.
 */
export function useNotes() {
  const notes = ref([])
  const loading = ref(true)
  const error = ref('')

  // Guards against out-of-order responses while the user types in search.
  let requestId = 0

  async function load(query = '') {
    const current = ++requestId

    loading.value = true
    error.value = ''

    try {
      const data = await notesApi.fetchNotes(query)
      if (current !== requestId) return
      notes.value = data
    } catch (err) {
      if (current !== requestId) return
      error.value = err.message
      notes.value = []
    } finally {
      if (current === requestId) loading.value = false
    }
  }

  async function create(payload) {
    const note = await notesApi.createNote(payload)
    notes.value = [note, ...notes.value]
    return note
  }

  async function update(id, payload) {
    const note = await notesApi.updateNote(id, payload)
    notes.value = notes.value.map((item) => (item.id === note.id ? note : item))
    return note
  }

  async function remove(id) {
    await notesApi.deleteNote(id)
    notes.value = notes.value.filter((item) => item.id !== id)
  }

  return { notes, loading, error, load, create, update, remove }
}
