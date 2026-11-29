<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Heart } from '@lucide/vue'
import { useAuth } from '@/composables/useAuth'
import { getToken } from '@/services/authService'
import { useSavedProperties } from '@/composables/useSavedProperties'
import type { Property } from '@/types/property'

const props = withDefaults(defineProps<{
  property: Pick<Property, 'id' | 'title' | 'publisher'>
  /** icon: round heart over a photo. full: labelled button on the property page. */
  variant?: 'icon' | 'full'
}>(), { variant: 'icon' })

const route = useRoute()
const router = useRouter()
const { user, isAuthenticated } = useAuth()
const saved = useSavedProperties()

// While a signed-in session is still loading, wait: the account decides whether the button applies.
// The token lives in storage (not reactive); reading the route re-checks it after each navigation,
// which settles once an expired session has been cleared.
const sessionLoading = computed(() => Boolean(route.fullPath && getToken()) && !user.value)
const visible = computed(() => !sessionLoading.value && saved.canSave.value && !saved.isOwnListing(props.property))
const isSaved = computed(() => saved.isSaved(props.property.id))
const busy = computed(() => saved.isBusy(props.property.id))
const label = computed(() =>
  isSaved.value ? `Remove ${props.property.title} from saved properties` : `Save ${props.property.title}`,
)

async function toggle() {
  if (!isAuthenticated.value) {
    saved.remember(props.property)
    await router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  await saved.setSaved(props.property.id, !isSaved.value, props.property.title)
}
</script>

<template>
  <button
    v-if="visible"
    type="button"
    class="save-button"
    :class="[`save-button--${variant}`, { 'is-saved': isSaved }]"
    :aria-pressed="isSaved"
    :aria-label="variant === 'icon' ? label : undefined"
    :title="variant === 'icon' ? label : undefined"
    :disabled="busy"
    data-testid="save-button"
    @click.stop.prevent="toggle"
  >
    <Heart :size="variant === 'icon' ? 20 : 18" :fill="isSaved ? 'currentColor' : 'none'" aria-hidden="true" />
    <span v-if="variant === 'full'">{{ busy ? 'Saving…' : isSaved ? 'Saved' : 'Save Property' }}</span>
  </button>
</template>

<style scoped>
.save-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px solid #cbd5e1;
  background: white;
  color: #142d4e;
  cursor: pointer;
  font-weight: 700;
  transition: background .15s, color .15s, border-color .15s;
}

.save-button:disabled { opacity: .65; cursor: progress; }
.save-button:focus-visible { outline: 3px solid #2563eb; outline-offset: 2px; }

.save-button--icon {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  border-color: transparent;
  box-shadow: 0 2px 10px #0f172a33;
}

.save-button--icon:hover { color: #be123c; }

.save-button--full {
  min-height: 44px;
  padding: 10px 18px;
  border-radius: 10px;
  font-size: 14px;
}

.save-button--full:hover { border-color: #be123c; color: #be123c; }

.save-button.is-saved { color: #be123c; }
.save-button--full.is-saved { background: #fff1f2; border-color: #fecdd3; }
</style>
