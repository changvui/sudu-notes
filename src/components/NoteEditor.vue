<script setup>
import { nextTick, reactive, ref, watch, onBeforeUnmount } from 'vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  note: { type: Object, default: null },
  saving: { type: Boolean, default: false },
  serverError: { type: String, default: '' },
})

const emit = defineEmits(['close', 'submit'])

const MAX_TITLE = 120
const MAX_CONTENT = 20000

const form = reactive({ title: '', content: '' })
const errors = reactive({ title: '', content: '' })
const titleInput = ref(null)

const isEditing = () => Boolean(props.note)

/* Reset the form every time the dialog opens. */
watch(
  () => props.open,
  async (open) => {
    if (!open) return

    form.title = props.note?.title ?? ''
    form.content = props.note?.content ?? ''
    errors.title = ''
    errors.content = ''

    await nextTick()
    titleInput.value?.focus()
  }
)

/* Stop the page behind the dialog from scrolling. */
watch(
  () => props.open,
  (open) => {
    document.body.style.overflow = open ? 'hidden' : ''
  }
)

onBeforeUnmount(() => {
  document.body.style.overflow = ''
})

function validate() {
  errors.title = form.title.trim() ? '' : 'Give the note a title.'
  errors.content =
    form.content.length > MAX_CONTENT
      ? `Content must be ${MAX_CONTENT.toLocaleString()} characters or fewer.`
      : ''

  return !errors.title && !errors.content
}

function submit() {
  if (props.saving || !validate()) return

  emit('submit', {
    title: form.title.trim(),
    content: form.content,
  })
}

function close() {
  if (props.saving) return
  emit('close')
}

function onBackdrop(event) {
  if (event.target === event.currentTarget) close()
}
</script>

<template>
  <Transition name="modal">
    <div
      v-if="open"
      class="modal"
      @mousedown="onBackdrop"
      @keydown.esc="close"
      @keydown.ctrl.enter.prevent="submit"
      @keydown.meta.enter.prevent="submit"
    >
      <div
        class="modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-title"
      >
        <header class="modal__header">
          <div>
            <p class="modal__eyebrow">
              {{ isEditing() ? 'Editing note' : 'New note' }}
            </p>
            <h2 id="editor-title" class="modal__title">
              {{ isEditing() ? 'Make a change' : 'What’s on your mind?' }}
            </h2>
          </div>

          <button
            class="icon-btn modal__close"
            type="button"
            aria-label="Close dialog"
            :disabled="saving"
            @click="close"
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </header>

        <div class="modal__body">
          <form id="note-form" novalidate @submit.prevent="submit">
            <div class="field">
              <label class="field__label" for="note-title">
                Title
                <span class="field__counter" :data-over="form.title.length > MAX_TITLE">
                  {{ form.title.length }}/{{ MAX_TITLE }}
                </span>
              </label>

              <input
                id="note-title"
                ref="titleInput"
                v-model="form.title"
                class="input"
                type="text"
                maxlength="200"
                autocomplete="off"
                placeholder="Grocery list, standup notes, a shower thought…"
                :aria-invalid="Boolean(errors.title)"
                :aria-describedby="errors.title ? 'title-error' : undefined"
              />
              <p v-if="errors.title" id="title-error" class="field__error">
                {{ errors.title }}
              </p>
            </div>

            <div class="field">
              <label class="field__label" for="note-content">
                Content
                <span
                  class="field__counter"
                  :data-over="form.content.length > MAX_CONTENT"
                >
                  {{ form.content.length.toLocaleString() }}/{{
                    MAX_CONTENT.toLocaleString()
                  }}
                </span>
              </label>

              <textarea
                id="note-content"
                v-model="form.content"
                class="textarea"
                placeholder="Start typing…"
                :aria-invalid="Boolean(errors.content)"
                :aria-describedby="errors.content ? 'content-error' : undefined"
              ></textarea>
              <p v-if="errors.content" id="content-error" class="field__error">
                {{ errors.content }}
              </p>
            </div>

            <p v-if="serverError" class="field__error" role="alert">
              {{ serverError }}
            </p>
          </form>
        </div>

        <footer class="modal__footer">
          <span class="hint">
            <kbd>Ctrl</kbd> + <kbd>Enter</kbd> to save · <kbd>Esc</kbd> to close
          </span>

          <div class="spacer"></div>

          <button class="btn btn--ghost" type="button" :disabled="saving" @click="close">
            Cancel
          </button>

          <button
            class="btn btn--primary"
            type="submit"
            form="note-form"
            :disabled="saving"
          >
            <span v-if="saving" class="spinner" aria-hidden="true"></span>
            {{ saving ? 'Saving…' : isEditing() ? 'Save changes' : 'Create note' }}
          </button>
        </footer>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.spinner {
  width: 14px;
  height: 14px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
