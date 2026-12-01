<script setup>
defineProps({
  toasts: { type: Array, default: () => [] },
})

defineEmits(['dismiss'])
</script>

<template>
  <div class="toasts" aria-live="polite" aria-atomic="false">
    <div
      v-for="toast in toasts"
      :key="toast.id"
      class="toast"
      :data-type="toast.type"
      :data-leaving="toast.leaving"
      role="status"
      @click="$emit('dismiss', toast.id)"
    >
      <span class="toast__dot" aria-hidden="true"></span>
      <span class="toast__text">{{ toast.message }}</span>
    </div>
  </div>
</template>
