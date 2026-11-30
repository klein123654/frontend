import { resetAdminWorkspace } from './adminWorkspace'
import { resetBrokerInquiries } from './brokerInquiries'
import { resetBrokerListings } from './brokerListings'
import { resetOwnerInquiries } from './ownerInquiries'
import { resetOwnerProperties } from './ownerProperties'

/** Clear every workspace store so one account never sees another account's data. */
export function resetWorkspaceStores(): void {
  resetOwnerInquiries()
  resetBrokerInquiries()
  resetOwnerProperties()
  resetBrokerListings()
  resetAdminWorkspace()
}
