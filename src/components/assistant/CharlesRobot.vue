<script setup lang="ts">
/** Charles, the friendly ButuanSpaces helper robot. Purely decorative. */
withDefaults(defineProps<{
  size?: number
  /** thinking: eyes look up and the antenna pulses while a reply is on its way. */
  mood?: 'happy' | 'thinking'
}>(), { size: 48, mood: 'happy' })
</script>

<template>
  <svg
    class="charles"
    :class="`charles--${mood}`"
    :width="size"
    :height="size"
    viewBox="0 0 64 64"
    aria-hidden="true"
    focusable="false"
  >
    <!-- antenna -->
    <line x1="32" y1="6" x2="32" y2="14" stroke="#142d4e" stroke-width="2.5" stroke-linecap="round" />
    <circle class="charles__light" cx="32" cy="6" r="4" fill="#fbbf24" />
    <!-- ears -->
    <rect x="5" y="27" width="6" height="14" rx="3" fill="#142d4e" />
    <rect x="53" y="27" width="6" height="14" rx="3" fill="#142d4e" />
    <!-- head -->
    <rect x="10" y="14" width="44" height="40" rx="14" fill="#2563eb" />
    <rect x="15" y="20" width="34" height="27" rx="10" fill="#eaf1ff" />
    <!-- eyes -->
    <g class="charles__eyes">
      <ellipse cx="25" cy="31" rx="3.6" ry="4.4" fill="#142d4e" />
      <ellipse cx="39" cy="31" rx="3.6" ry="4.4" fill="#142d4e" />
      <circle cx="26.2" cy="29.4" r="1.2" fill="#ffffff" />
      <circle cx="40.2" cy="29.4" r="1.2" fill="#ffffff" />
    </g>
    <!-- cheeks -->
    <circle cx="20" cy="38" r="2.4" fill="#fda4af" opacity=".85" />
    <circle cx="44" cy="38" r="2.4" fill="#fda4af" opacity=".85" />
    <!-- smile -->
    <path class="charles__mouth" d="M26 38.5 Q32 44 38 38.5" fill="none" stroke="#142d4e" stroke-width="2.4" stroke-linecap="round" />
  </svg>
</template>

<style scoped>
.charles { display: block; overflow: visible; }
.charles__eyes { transform-origin: 32px 31px; animation: charles-blink 4.5s infinite; }
.charles__light { transform-origin: 32px 6px; }
.charles--thinking .charles__eyes { animation: none; transform: translateY(-2.5px); }
.charles--thinking .charles__light { animation: charles-pulse .9s ease-in-out infinite; }
.charles--thinking .charles__mouth { d: path('M28 40 Q32 41.5 36 40'); }

@keyframes charles-blink {
  0%, 92%, 100% { transform: scaleY(1); }
  95% { transform: scaleY(.1); }
}

@keyframes charles-pulse {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.35); opacity: .6; }
}

@media (prefers-reduced-motion: reduce) {
  .charles__eyes, .charles--thinking .charles__light { animation: none; }
}
</style>
