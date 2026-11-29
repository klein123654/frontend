import { computed, ref, watch } from 'vue'
import { useAuth } from '@/composables/useAuth'
import { fetchSavedProperties, removeSavedProperty, saveProperty } from '@/services/savedPropertyService'
import type { Property } from '@/types/property'

/** Listing a signed-out visitor tried to save; saved for them after they sign in. */
const PENDING_KEY = 'butuanspaces_pending_save'

const savedIds = ref<Set<number>>(new Set())
const busyIds = ref<Set<number>>(new Set())
const notice = ref<{ text: string; error: boolean; at: number } | null>(null)
let loadedFor: number | null = null
let loading: Promise<void> | null = null
let watching = false

interface PendingSave {
  id: number
  title: string
  publisherId: number | null
}

function readPending(): PendingSave | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? 'null') as PendingSave | null
    return value && Number.isInteger(value.id) && value.id > 0 ? value : null
  } catch {
    return null
  }
}

function writePending(value: PendingSave | null) {
  try {
    if (value === null) sessionStorage.removeItem(PENDING_KEY)
    else sessionStorage.setItem(PENDING_KEY, JSON.stringify(value))
  } catch {
    // Without storage the visitor simply taps the heart again after signing in.
  }
}

function announce(text: string, error = false) {
  notice.value = { text, error, at: Date.now() }
}

function setHas(source: Set<number>, id: number, present: boolean): Set<number> {
  const next = new Set(source)
  if (present) next.add(id)
  else next.delete(id)
  return next
}

/**
 * Which listings the signed-in buyer, owner or broker has saved.
 * The list loads once per sign-in and is shared by every Save button.
 */
export function useSavedProperties() {
  const { user, isAuthenticated } = useAuth()

  /** Admins never save; everyone else may, except on their own listings. */
  const canSave = computed(() => !user.value || user.value.role !== 'admin')

  function isOwnListing(property: Pick<Property, 'publisher'>): boolean {
    return Boolean(user.value && property.publisher && property.publisher.id === user.value.id)
  }

  async function load(): Promise<void> {
    const current = user.value
    if (!current || current.role === 'admin' || !isAuthenticated.value) {
      savedIds.value = new Set()
      loadedFor = null
      return
    }
    if (loadedFor === current.id) return
    if (loading) return loading

    loading = fetchSavedProperties()
      .then((listings) => {
        savedIds.value = new Set(listings.map((listing) => listing.id))
        loadedFor = current.id
      })
      .catch(() => {
        // Hearts start empty; saving still works and corrects the state.
      })
      .finally(() => {
        loading = null
      })
    return loading
  }

  async function setSaved(id: number, save: boolean, title = 'Property'): Promise<boolean> {
    if (busyIds.value.has(id)) return false
    busyIds.value = setHas(busyIds.value, id, true)
    try {
      if (save) await saveProperty(id)
      else await removeSavedProperty(id)
      savedIds.value = setHas(savedIds.value, id, save)
      announce(save ? `Saved “${title}” to your saved properties.` : `Removed “${title}” from your saved properties.`)
      return true
    } catch (cause) {
      announce(cause instanceof Error && cause.message ? cause.message : 'Unable to update your saved properties. Please try again.', true)
      return false
    } finally {
      busyIds.value = setHas(busyIds.value, id, false)
    }
  }

  function remember(property: Pick<Property, 'id' | 'title' | 'publisher'>) {
    writePending({ id: property.id, title: property.title, publisherId: property.publisher?.id ?? null })
  }

  /** Called once from the app shell: reloads saved ids on sign-in and finishes a pending save. */
  function watchSession() {
    if (watching) return
    watching = true
    watch(
      () => user.value?.id ?? null,
      async () => {
        await load()
        const pending = readPending()
        if (!pending || !user.value) return
        writePending(null)
        if (user.value.role === 'admin' || pending.publisherId === user.value.id || savedIds.value.has(pending.id)) return
        await setSaved(pending.id, true, pending.title)
      },
      { immediate: true },
    )
  }

  return {
    savedIds,
    busyIds,
    notice,
    canSave,
    isOwnListing,
    isSaved: (id: number) => savedIds.value.has(id),
    isBusy: (id: number) => busyIds.value.has(id),
    load,
    setSaved,
    remember,
    watchSession,
    dismissNotice: () => {
      notice.value = null
    },
  }
}
