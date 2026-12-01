/**
 * Thin wrapper around the notes REST API.
 * Every function returns parsed data or throws an Error whose message is safe
 * to show in the UI.
 */

const BASE = '/api'

async function request(path, { method = 'GET', body } = {}) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })

  // 204 No Content (DELETE) has no body to parse.
  if (response.status === 204) return null

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    const error = new Error(
      payload?.error?.message ?? `Request failed with status ${response.status}`
    )
    error.status = response.status
    error.fields = payload?.error?.fields ?? null
    throw error
  }

  return payload
}

export function fetchNotes(query = '') {
  const trimmed = query.trim()
  const suffix = trimmed ? `?q=${encodeURIComponent(trimmed)}` : ''
  return request(`/notes${suffix}`).then((payload) => payload?.data ?? [])
}

export function createNote(payload) {
  return request('/notes', { method: 'POST', body: payload }).then((r) => r.data)
}

export function updateNote(id, payload) {
  return request(`/notes/${id}`, { method: 'PUT', body: payload }).then((r) => r.data)
}

export function deleteNote(id) {
  return request(`/notes/${id}`, { method: 'DELETE' })
}
