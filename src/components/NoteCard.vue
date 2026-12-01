<script setup>
import { computed } from 'vue'
import { formatDateTime, timeAgo } from '@/utils/format'

const props = defineProps({
  note: { type: Object, required: true },
  index: { type: Number, default: 0 },
  busy: { type: Boolean, default: false },
})

const emit = defineEmits(['edit', 'delete'])

// Cap the stagger so the last card does not wait a second to appear.
const style = computed(() => ({ '--i': Math.min(props.index, 8) }))

const preview = computed(() => props.note.content.trim())

const relativeTime = computed(() => timeAgo(props.note.updatedAt))
const exactTime = computed(() => formatDateTime(props.note.updatedAt))
</script>

<template>
  <article
    class="card"
    :style="style"
    :data-busy="busy"
    role="button"
    tabindex="0"
    :aria-label="`Edit note: ${note.title}`"
    @click="emit('edit', note)"
    @keydown.enter.prevent="emit('edit', note)"
    @keydown.space.prevent="emit('edit', note)"
  >
    <h3 class="card__title">{{ note.title }}</h3>

    <p v-if="preview" class="card__body">{{ preview }}</p>
    <p v-else class="card__body card__body--empty">No content yet.</p>

    <footer class="card__footer">
      <time class="card__time" :datetime="note.updatedAt" :title="exactTime">
        {{ relativeTime }}
      </time>

      <div class="card__actions">
        <button
          class="icon-btn"
          type="button"
          title="Edit note"
          aria-label="Edit note"
          @click.stop="emit('edit', note)"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
        </button>

        <button
          class="icon-btn icon-btn--danger"
          type="button"
          title="Delete note"
          aria-label="Delete note"
          @click.stop="emit('delete', note)"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M3 6h18" />
            <path d="M8 6V4h8v2" />
            <path d="M19 6l-1 14H6L5 6" />
            <path d="M10 11v5M14 11v5" />
          </svg>
        </button>
      </div>
    </footer>
  </article>
</template>
