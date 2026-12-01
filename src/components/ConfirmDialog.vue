<script setup>
import { nextTick, ref, watch } from 'vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  noteTitle: { type: String, default: '' },
  busy: { type: Boolean, default: false },
})

const emit = defineEmits(['cancel', 'confirm'])

const cancelButton = ref(null)

watch(
  () => props.open,
  async (open) => {
    if (!open) return
    await nextTick()
    // Cancel is the safe default — pressing Enter here must not delete anything.
    cancelButton.value?.focus()
  }
)

function onBackdrop(event) {
  if (event.target === event.currentTarget && !props.busy) emit('cancel')
}
</script>

<template>
  <Transition name="modal">
    <div
      v-if="open"
      class="modal"
      @mousedown="onBackdrop"
      @keydown.esc="!busy && emit('cancel')"
    >
      <div
        class="modal__panel modal__panel--sm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-text"
      >
        <div class="confirm">
          <div class="confirm__icon" aria-hidden="true">
            <svg
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M3 6h18" />
              <path d="M8 6V4h8v2" />
              <path d="M19 6l-1 14H6L5 6" />
              <path d="M10 11v5M14 11v5" />
            </svg>
          </div>

          <h2 id="confirm-title" class="confirm__title">Delete this note?</h2>

          <p id="confirm-text" class="confirm__text">
            <strong>{{ noteTitle || 'This note' }}</strong> will be removed for
            good. This can’t be undone.
          </p>

          <div class="confirm__actions">
            <button
              ref="cancelButton"
              class="btn btn--ghost"
              type="button"
              :disabled="busy"
              @click="emit('cancel')"
            >
              Keep it
            </button>

            <button
              class="btn btn--danger"
              type="button"
              :disabled="busy"
              @click="emit('confirm')"
            >
              {{ busy ? 'Deleting…' : 'Delete' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>
