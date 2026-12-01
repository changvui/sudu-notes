<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'

import ConfirmDialog from '@/components/ConfirmDialog.vue'
import NoteCard from '@/components/NoteCard.vue'
import NoteEditor from '@/components/NoteEditor.vue'
import ToastStack from '@/components/ToastStack.vue'

import { useNotes } from '@/composables/useNotes'
import { useToasts } from '@/composables/useToasts'

const { notes, loading, error, load, create, update, remove } = useNotes()
const { toasts, push: toast, dismiss: dismissToast } = useToasts()

/* ------------------------------- Listing ------------------------------- */

const query = ref('')
const sort = ref('updated')
const stuck = ref(false)

// Small debounce so each keystroke does not hit the API.
let searchTimer
watch(query, (value) => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => load(value), 220)
})

const visibleNotes = computed(() => {
  const list = [...notes.value]

  if (sort.value === 'title') {
    return list.sort((a, b) =>
      a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
    )
  }

  return list.sort(
    (a, b) =>
      b.updatedAt.localeCompare(a.updatedAt) || b.id - a.id
  )
})

const isSearching = computed(() => query.value.trim().length > 0)

const countLabel = computed(() => {
  const count = visibleNotes.value.length
  if (isSearching.value) return `${count} match${count === 1 ? '' : 'es'}`
  return `${count} note${count === 1 ? '' : 's'}`
})

function clearSearch() {
  query.value = ''
  load('')
}

/* -------------------------------- Editor ------------------------------- */

const editor = reactive({
  open: false,
  note: null,
  saving: false,
  error: '',
})

function openCreate() {
  editor.note = null
  editor.error = ''
  editor.open = true
}

function openEdit(note) {
  editor.note = note
  editor.error = ''
  editor.open = true
}

function closeEditor() {
  if (editor.saving) return
  editor.open = false
}

async function submitNote(payload) {
  editor.saving = true
  editor.error = ''

  try {
    if (editor.note) {
      await update(editor.note.id, payload)
      toast('Note updated', 'success')
    } else {
      await create(payload)
      toast('Note created', 'success')

      // A brand-new note may not match an active filter — clear it so the
      // user can actually see what they just wrote.
      if (isSearching.value) clearSearch()
    }

    editor.open = false
  } catch (err) {
    editor.error = err.message
  } finally {
    editor.saving = false
  }
}

/* ------------------------------- Deleting ------------------------------ */

const confirm = reactive({
  open: false,
  note: null,
  busy: false,
})

function askDelete(note) {
  confirm.note = { id: note.id, title: note.title }
  confirm.open = true
}

async function confirmDelete() {
  if (!confirm.note) return

  confirm.busy = true

  try {
    await remove(confirm.note.id)
    toast('Note deleted', 'success')
    confirm.open = false
  } catch (err) {
    toast(err.message, 'error')
  } finally {
    confirm.busy = false
  }
}

/* -------------------------------- Chrome ------------------------------- */

function onScroll() {
  stuck.value = window.scrollY > 8
}

onMounted(() => {
  load()
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
})

onBeforeUnmount(() => {
  clearTimeout(searchTimer)
  window.removeEventListener('scroll', onScroll)
})
</script>

<template>
  <header class="topbar" :data-stuck="stuck">
    <div class="shell topbar__inner">
      <div class="brand">
        <span class="brand__mark" aria-hidden="true">
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
          >
            <path d="M4 7h16M4 12h16M4 17h10" />
          </svg>
        </span>

        <span>
          <span class="brand__name">Sudu<em>.</em></span>
          <span class="brand__tag">Notes</span>
        </span>
      </div>

      <div class="search">
        <span class="search__icon" aria-hidden="true">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </span>

        <input
          v-model="query"
          class="search__input"
          type="search"
          placeholder="Search notes…"
          aria-label="Search notes"
        />

        <button
          v-if="query"
          class="search__clear"
          type="button"
          aria-label="Clear search"
          @click="clearSearch"
        >
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <button class="btn btn--primary" type="button" @click="openCreate">
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
        <span class="btn__label--optional">New note</span>
      </button>
    </div>
  </header>

  <main class="shell" style="flex: 1">
    <div class="toolbar">
      <h1 class="toolbar__title">Your <em>notes</em></h1>
      <span class="toolbar__count">{{ countLabel }}</span>

      <div class="toolbar__spacer"></div>

      <label class="sort">
        Sort
        <select v-model="sort" aria-label="Sort notes">
          <option value="updated">Recently updated</option>
          <option value="title">Title A–Z</option>
        </select>
      </label>
    </div>

    <div v-if="error" class="alert" role="alert">
      <svg
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        style="flex-shrink: 0; margin-top: 1px"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v5M12 16.5v.01" />
      </svg>

      <span>{{ error }}</span>
      <button class="alert__retry" type="button" @click="load(query)">Retry</button>
    </div>

    <section class="grid" aria-label="Notes">
      <template v-if="loading && notes.length === 0">
        <div v-for="n in 6" :key="`skeleton-${n}`" class="skeleton"></div>
      </template>

      <template v-else>
        <NoteCard
          v-for="(note, index) in visibleNotes"
          :key="note.id"
          :note="note"
          :index="index"
          @edit="openEdit"
          @delete="askDelete"
        />
      </template>

      <div v-if="!loading && visibleNotes.length === 0" class="empty">
        <span class="empty__icon" aria-hidden="true">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z" />
            <path d="M14 3v6h6" />
            <path d="M9 14h6M9 17h4" />
          </svg>
        </span>

        <template v-if="isSearching">
          <h2 class="empty__title">Nothing matched</h2>
          <p class="empty__text">
            No notes contain “{{ query.trim() }}”. Try a shorter word, or clear
            the search.
          </p>
          <button class="btn btn--ghost btn--sm" type="button" @click="clearSearch">
            Clear search
          </button>
        </template>

        <template v-else>
          <h2 class="empty__title">A blank page</h2>
          <p class="empty__text">
            Every good idea starts somewhere. Write your first note and it will
            show up right here.
          </p>
          <button class="btn btn--primary btn--sm" type="button" @click="openCreate">
            Write the first note
          </button>
        </template>
      </div>
    </section>
  </main>

  <footer class="footer shell">
    <span>Sudu Notes — Vue 3 · Express · SQLite</span>
    <span class="footer__spacer"></span>
    <a href="/api/notes" target="_blank" rel="noopener">REST API ↗</a>
  </footer>

  <NoteEditor
    :open="editor.open"
    :note="editor.note"
    :saving="editor.saving"
    :server-error="editor.error"
    @close="closeEditor"
    @submit="submitNote"
  />

  <ConfirmDialog
    :open="confirm.open"
    :note-title="confirm.note?.title ?? ''"
    :busy="confirm.busy"
    @cancel="confirm.open = false"
    @confirm="confirmDelete"
  />

  <ToastStack :toasts="toasts" @dismiss="dismissToast" />
</template>
