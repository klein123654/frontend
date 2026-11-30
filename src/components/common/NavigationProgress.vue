<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'

/** Wait this long before showing the bar, so instant page changes don't flicker. */
const SHOW_DELAY_MS = 120

const router = useRouter()
const visible = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

function start() {
  clearTimeout(timer)
  timer = setTimeout(() => { visible.value = true }, SHOW_DELAY_MS)
}

function done() {
  clearTimeout(timer)
  visible.value = false
}

const removeBefore = router.beforeEach(() => { start() })
const removeAfter = router.afterEach(() => { done() })
const removeError = router.onError(() => { done() })

onBeforeUnmount(() => {
  done()
  removeBefore()
  removeAfter()
  removeError()
})
</script>

<template>
  <div
    v-if="visible"
    class="navigation-progress"
    role="progressbar"
    aria-label="Loading page"
    data-testid="navigation-progress"
  >
    <span class="navigation-progress__bar"></span>
  </div>
</template>

<style scoped>
.navigation-progress {
  position: fixed;
  inset: 0 0 auto;
  z-index: 2000;
  height: 3px;
  overflow: hidden;
  background: rgba(37, 99, 235, 0.15);
  pointer-events: none;
}

.navigation-progress__bar {
  position: absolute;
  inset: 0 auto 0 0;
  width: 40%;
  background: #2563eb;
  animation: navigation-progress 1.1s ease-in-out infinite;
}

@keyframes navigation-progress {
  from { transform: translateX(-100%); }
  to { transform: translateX(250%); }
}

@media (prefers-reduced-motion: reduce) {
  .navigation-progress__bar {
    width: 100%;
    animation: none;
    opacity: 0.8;
  }
}
</style>
