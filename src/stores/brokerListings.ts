import { ref } from 'vue'
import { createMyListing, deleteMyListing, fetchMyListings, updateListingAvailability, updateMyListing } from '@/services/propertyService'
import type { ListingAvailability } from '@/types/property'
import type { BrokerListing, BrokerListingInput } from '@/data/broker/brokerListings'

export const allBrokerListings = ref<BrokerListing[]>([])
/** True once the first load finished, so pages can tell "loading" from "not found". */
export const brokerListingsLoaded = ref(false)

export async function loadBrokerListings(): Promise<void> {
  try {
    allBrokerListings.value = await fetchMyListings() as BrokerListing[]
  } finally {
    brokerListingsLoaded.value = true
  }
}

export function getBrokerListing(id: number): BrokerListing | undefined {
  return allBrokerListings.value.find((item) => item.id === id)
}

/** Brokers can edit any of their own listings; editing a live or pending one sends it back to review. */
export function getEditableBrokerListing(id: number): BrokerListing | undefined {
  return allBrokerListings.value.find((item) => item.id === id)
}

export async function addBrokerListing(input: BrokerListingInput): Promise<BrokerListing> {
  const listing = await createMyListing({ ...input, images: input.images ?? [] })
  const result = listing as BrokerListing
  allBrokerListings.value = [result, ...allBrokerListings.value]
  return result
}

/** Saves changes to a broker listing; throws with a user-facing message on failure. */
export async function updateBrokerListing(id: number, input: BrokerListingInput): Promise<BrokerListing> {
  const updated = await updateMyListing(id, { ...input, images: input.images ?? [] }) as BrokerListing
  allBrokerListings.value = allBrokerListings.value.map((item) => item.id === id ? updated : item)
  return updated
}

export async function deleteBrokerListing(id: number): Promise<boolean> {
  try {
    await deleteMyListing(id)
    allBrokerListings.value = allBrokerListings.value.filter((item) => item.id !== id)
    return true
  } catch {
    return false
  }
}

/** Save a listing's availability. Resolves to an error message, or '' on success. */
export async function setBrokerListingAvailability(id: number, availability: ListingAvailability): Promise<string> {
  try {
    const listing = await updateListingAvailability(id, availability) as BrokerListing
    allBrokerListings.value = allBrokerListings.value.map((item) => item.id === id ? listing : item)
    return ''
  } catch (error) {
    return error instanceof Error ? error.message : 'Unable to update availability.'
  }
}

/** Forget the previous account's listings when the signed-in account changes. */
export function resetBrokerListings(): void {
  allBrokerListings.value = []
  brokerListingsLoaded.value = false
}
