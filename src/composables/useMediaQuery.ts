import { onBeforeUnmount, onMounted, ref } from 'vue'

/** True while the media query matches, e.g. useMediaQuery('(max-width: 650px)'). */
export function useMediaQuery(query: string) {
  const matches = ref(typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches)
  let list: MediaQueryList | null = null
  const update = (event: MediaQueryListEvent) => {
    matches.value = event.matches
  }

  onMounted(() => {
    if (typeof window.matchMedia !== 'function') return
    list = window.matchMedia(query)
    matches.value = list.matches
    list.addEventListener('change', update)
  })
  onBeforeUnmount(() => list?.removeEventListener('change', update))

  return matches
}
