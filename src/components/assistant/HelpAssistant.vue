<script setup lang="ts">
import { defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue'
import CharlesRobot from './CharlesRobot.vue'

// The chat window loads only when someone opens it.
const AssistantPanel = defineAsyncComponent(() => import('./AssistantPanel.vue'))

const NUDGE_KEY = 'butuanspaces_charles_nudged'

const open = ref(false)
const nudge = ref(false)
const launcher = ref<HTMLButtonElement | null>(null)
let nudgeTimer: ReturnType<typeof setTimeout> | undefined
let hideTimer: ReturnType<typeof setTimeout> | undefined

function toggle() {
  open.value = !open.value
  dismissNudge()
}

function close() {
  open.value = false
  launcher.value?.focus()
}

function dismissNudge() {
  nudge.value = false
  try {
    localStorage.setItem(NUDGE_KEY, '1')
  } catch {
    // Without storage the greeting may simply show again next visit.
  }
}

onMounted(() => {
  let seen = false
  try {
    seen = localStorage.getItem(NUDGE_KEY) === '1'
  } catch {
    seen = true
  }
  if (seen) return
  nudgeTimer = setTimeout(() => {
    if (open.value) return
    nudge.value = true
    hideTimer = setTimeout(dismissNudge, 9000)
  }, 5000)
})

onBeforeUnmount(() => {
  clearTimeout(nudgeTimer)
  clearTimeout(hideTimer)
})
</script>

<template>
  <div class="help-assistant">
    <AssistantPanel v-if="open" @close="close" />

    <div v-if="nudge && !open" class="nudge" data-testid="charles-nudge">
      <span>Hi! I'm Charles 👋 Need help finding your way around?</span>
      <button type="button" aria-label="Dismiss" @click="dismissNudge">×</button>
    </div>

    <button
      ref="launcher"
      type="button"
      class="launcher"
      :class="{ 'launcher--open': open }"
      :aria-expanded="open"
      aria-controls="charles-panel"
      :aria-label="open ? 'Close the help chat' : 'Ask Charles, the help robot'"
      :title="open ? 'Close the help chat' : 'Need help? Ask Charles'"
      data-testid="charles-launcher"
      @click="toggle"
    >
      <span v-if="open" class="launcher__close" aria-hidden="true">×</span>
      <CharlesRobot v-else :size="46" />
    </button>
  </div>
</template>

<style scoped>
.help-assistant {
  position: fixed;
  right: 20px;
  bottom: calc(20px + env(safe-area-inset-bottom));
  z-index: 1150;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
  pointer-events: none;
}

.help-assistant > * { pointer-events: auto; }

.launcher {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border: 3px solid #ffffff;
  border-radius: 50%;
  background: #dbeafe;
  box-shadow: 0 10px 28px #142d4e40;
  cursor: pointer;
  transition: transform .18s ease, box-shadow .18s ease;
}

.launcher:hover { transform: translateY(-3px) rotate(-4deg); box-shadow: 0 14px 32px #142d4e55; }
.launcher:focus-visible { outline: 3px solid #2563eb; outline-offset: 3px; }
.launcher--open { background: #142d4e; }
.launcher__close { color: #ffffff; font-size: 34px; line-height: 1; }

.nudge {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  max-width: 250px;
  padding: 12px 10px 12px 14px;
  border-radius: 16px 16px 4px 16px;
  background: #ffffff;
  color: #142d4e;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
  box-shadow: 0 10px 30px #142d4e33;
  animation: nudge-in .35s ease-out;
}

.nudge button { border: 0; background: none; color: #5e6d82; font-size: 18px; line-height: 1; cursor: pointer; padding: 0 2px; }

@keyframes nudge-in { from { opacity: 0; transform: translateY(8px); } }

@media (max-width: 640px) {
  .help-assistant { right: 14px; bottom: calc(14px + env(safe-area-inset-bottom)); }
  .launcher { width: 56px; height: 56px; }
}

@media (prefers-reduced-motion: reduce) {
  .launcher, .nudge { transition: none; animation: none; }
}
</style>
