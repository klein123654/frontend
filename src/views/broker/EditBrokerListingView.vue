<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import BrokerListingForm from '@/components/forms/BrokerListingForm.vue'
import SaveResultDialog from '@/components/common/SaveResultDialog.vue'
import { getEditableBrokerListing, updateBrokerListing, loadBrokerListings, brokerListingsLoaded } from '@/stores/brokerListings'
import type { BrokerListingInput } from '@/data/broker/brokerListings'
import { REVIEW_ON_EDIT_NOTICE, editRequiresReview } from '@/utils/listingRules'
import { clearFormDraft } from '@/composables/useFormDraft'
import { useBrokerVerification } from '@/composables/useBrokerVerification'
import { useListingSaveDialog } from '@/composables/useListingSaveDialog'

const route = useRoute()
const id = computed(() => Number(route.params.id))
const listing = computed(() => getEditableBrokerListing(id.value))
const warning = ref('')
const { canManageListings, verificationLoading, blockedMessage } = useBrokerVerification()
onMounted(() => loadBrokerListings().catch((error) => { warning.value = error instanceof Error ? error.message : 'Unable to load listings.' }))
const { dialog, busy, primaryLabel, submit, primary, close } = useListingSaveDialog<BrokerListingInput>({
  mode: 'edit',
  listPath: '/broker/listings',
  save: (input) => updateBrokerListing(id.value, input),
  afterSave: () => clearFormDraft(`broker-listing-${route.fullPath}`),
})
</script>
<template><AppSidebar role="broker"><main class="page"><RouterLink class="back" to="/broker/listings">← Back to My Listings</RouterLink><template v-if="listing"><span class="eyebrow">BROKER WORKSPACE</span><h1>Edit Listing</h1><p>Update your listing details.</p><p v-if="editRequiresReview(listing.status)" class="warning" role="note">{{ REVIEW_ON_EDIT_NOTICE }}</p><div v-if="warning" class="warning" role="alert">{{ warning }}</div><div v-if="!verificationLoading && !canManageListings" class="warning" role="status">{{ blockedMessage }}</div><BrokerListingForm v-else-if="canManageListings" edit :initial="listing" @save="submit"/><SaveResultDialog :open="dialog.open" :variant="dialog.variant" :title="dialog.title" :message="dialog.message" :note="dialog.note" :primary-label="primaryLabel" link-label="View my listings" link-to="/broker/listings" :busy="busy" @primary="primary" @close="close"/></template><p v-else-if="!brokerListingsLoaded" class="loading-state" role="status">Loading listing…</p><div v-else class="unavailable"><h1>Listing Cannot Be Edited</h1><p>This listing does not exist or is not editable.</p><RouterLink to="/broker/listings">Return to My Listings</RouterLink></div></main></AppSidebar></template>
<style scoped>.page{max-width:1080px;margin:auto}.back{display:block;margin-bottom:26px;color:#5e6d82;text-decoration:none;font-size:12px}.eyebrow{color:#2563eb;font-size:11px;letter-spacing:1.3px;font-weight:800}h1{color:#142d4e;margin:12px 0}p{font-size:13px;color:#5e6d82;margin:0 0 23px}.unavailable{background:white;padding:35px;border:1px solid #e2e8f0;border-radius:12px}.unavailable a{color:#2563eb}.warning{background:#fffbeb;color:#92400e;border:1px solid #fde68a;padding:13px;margin-bottom:20px;border-radius:8px;font-size:12px}</style>
