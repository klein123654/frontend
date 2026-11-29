<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue'
import { useSavedProperties } from '@/composables/useSavedProperties'

const saved = useSavedProperties()
saved.watchSession()

let timer: ReturnType<typeof setTimeout> | undefined

watch(saved.notice, (value) => {
  clearTimeout(timer)
  if (value) timer = setTimeout(saved.dismissNotice, value.error ? 7000 : 4000)
})

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="saved-notice-region" aria-live="polite">
    <div
      v-if="saved.notice.value"
      :key="saved.notice.value.at"
      class="saved-notice"
      :class="{ 'saved-notice--error': saved.notice.value.error }"
      :role="saved.notice.value.error ? 'alert' : 'status'"
      data-testid="saved-notice"
    >
      <span>{{ saved.notice.value.text }}</span>
      <RouterLink v-if="!saved.notice.value.error" to="/buyer/saved-properties" @click="saved.dismissNotice">View saved</RouterLink>
      <button type="button" aria-label="Dismiss" @click="saved.dismissNotice">×</button>
    </div>
  </div>
</template>

<style scoped>
.saved-notice-region {
  position: fixed;
  left: 50%;
  bottom: 24px;
  z-index: 1200;
  width: min(560px, calc(100vw - 32px));
  transform: translateX(-50%);
  pointer-events: none;
}

.saved-notice {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 14px 12px 18px;
  border-radius: 12px;
  background: #142d4e;
  color: white;
  font-size: 14px;
  line-height: 1.4;
  box-shadow: 0 12px 30px #0f172a40;
  pointer-events: auto;
}

.saved-notice span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.saved-notice a { color: #bfdbfe; font-weight: 700; white-space: nowrap; }
.saved-notice button { border: 0; background: transparent; color: white; font-size: 20px; line-height: 1; cursor: pointer; padding: 4px 6px; }
.saved-notice--error { background: #991b1b; }

/* Stay clear of the help robot button on phones. */
@media (max-width: 640px) {
  .saved-notice-region { bottom: 84px; }
}
</style>
