import { nextTick } from 'vue'
import { describe, expect, it } from 'vitest'
import { useAuth } from '@/composables/useAuth'
import { allOwnerInquiries, ownerInquiriesLoaded } from '@/stores/ownerInquiries'
import { allBrokerListings, brokerListingsLoaded } from '@/stores/brokerListings'
import type { AuthUser } from '@/types/user'
import type { OwnerInquiry } from '@/data/owner/ownerInquiries'
import type { BrokerListing } from '@/data/broker/brokerListings'

const account = (id: number) => ({ id, name: `User ${id}`, email: `user${id}@example.test`, role: 'owner' }) as AuthUser

describe('workspace stores', () => {
  it('forget the previous account data when a different account signs in or out', async () => {
    const { user } = useAuth()
    user.value = account(1)
    await nextTick()
    allOwnerInquiries.value = [{ id: 9 } as OwnerInquiry]
    allBrokerListings.value = [{ id: 7 } as BrokerListing]
    ownerInquiriesLoaded.value = true
    brokerListingsLoaded.value = true

    user.value = account(2)
    await nextTick()

    expect(allOwnerInquiries.value).toEqual([])
    expect(allBrokerListings.value).toEqual([])
    expect(ownerInquiriesLoaded.value).toBe(false)
    expect(brokerListingsLoaded.value).toBe(false)

    allOwnerInquiries.value = [{ id: 10 } as OwnerInquiry]
    user.value = null
    await nextTick()
    expect(allOwnerInquiries.value).toEqual([])
  })

  it('keep the data when the same account refreshes its details', async () => {
    const { user } = useAuth()
    user.value = account(3)
    await nextTick()
    allOwnerInquiries.value = [{ id: 11 } as OwnerInquiry]

    user.value = { ...account(3), name: 'Renamed' }
    await nextTick()

    expect(allOwnerInquiries.value).toHaveLength(1)
  })
})
