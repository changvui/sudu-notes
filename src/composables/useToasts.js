import { ref } from 'vue'

let nextId = 0

/**
 * Tiny toast queue. Each toast animates out before it is removed so the
 * exit transition is not cut off by an immediate unmount.
 */
export function useToasts() {
  const toasts = ref([])

  function dismiss(id) {
    const toast = toasts.value.find((item) => item.id === id)
    if (!toast || toast.leaving) return

    toast.leaving = true
    setTimeout(() => {
      toasts.value = toasts.value.filter((item) => item.id !== id)
    }, 220)
  }

  function push(message, type = 'info', duration = 3200) {
    const id = ++nextId
    toasts.value.push({ id, message, type, leaving: false })

    if (duration > 0) {
      setTimeout(() => dismiss(id), duration)
    }

    return id
  }

  return { toasts, push, dismiss }
}
