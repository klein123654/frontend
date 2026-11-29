<script setup lang="ts">
import { formatPeso, formatPricePerSqm } from '@/utils/format'
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAuth } from '@/composables/useAuth'
import type { Property } from '@/types/property'
import { fetchPublicProperty } from '@/services/propertyService'
import { ApiRequestError } from '@/services/api'
import PropertyGallery from '@/components/property/PropertyGallery.vue'
import InquiryForm from '@/components/forms/InquiryForm.vue'
import PublisherContactCard from '@/components/publisher/PublisherContactCard.vue'
import VerifiedBadge from '@/components/publisher/VerifiedBadge.vue'
import AvailabilityBadge from '@/components/common/AvailabilityBadge.vue'
import { AVAILABILITY_META, acceptsInquiries } from '@/utils/availability'
import SaveButton from '@/components/property/SaveButton.vue'
import ReportListing from '@/components/property/ReportListing.vue'
import { setPageMeta } from '@/utils/pageMeta'

// Leaflet is large, so the map loads separately after the listing details render.
const LocationMap = defineAsyncComponent(() => import('@/components/property/LocationMap.vue'))

const route = useRoute()
const propertiesPath = '/properties'
const property = ref<Property | null>(null)
const loading = ref(true)
const error = ref('')
const openStreetMapSearchUrl = computed(() => {
  const query = property.value?.location || 'Butuan City'
  return `https://www.openstreetmap.org/search?query=${encodeURIComponent(query)}`
})

const formatPrice = formatPeso
const { user } = useAuth()
/** The signed-in owner or broker looking at their own listing. */
const isOwnListing = computed(() => Boolean(user.value && property.value?.publisher && property.value.publisher.id === user.value.id))
const ownListingPath = computed(() => property.value ? `/${user.value?.role === 'broker' ? 'broker/listings' : 'owner/properties'}/${property.value.id}` : '/')
const canInquire = computed(() => !isOwnListing.value && acceptsInquiries(property.value?.availability))
const similarListingsLink = computed(() => ({
  path: propertiesPath,
  query: {
    ...(property.value?.type ? { type: property.value.type } : {}),
    ...(property.value?.barangay ? { barangay: property.value.barangay } : {}),
  },
}))

async function loadProperty() {
  const id = String(route.params.id ?? '')

  loading.value = true
  error.value = ''
  property.value = null

  try {
    property.value = await fetchPublicProperty(id)
    setPageMeta(
      `${property.value.title} – ${property.value.listingType} in ${property.value.location || 'Butuan City'}`,
      property.value.description,
    )
  } catch (cause) {
    // A missing listing is explained by the page itself; only show other
    // failures (e.g. the server being unavailable) to the visitor.
    const isNotFound = cause instanceof ApiRequestError && cause.status === 404
    error.value = isNotFound
      ? ''
      : cause instanceof ApiRequestError
        ? cause.message
        : 'Unable to load this property. Please try again.'
  } finally {
    loading.value = false
  }
}

watch(() => route.params.id, loadProperty, { immediate: true })

// Phones get a bottom action bar; floating buttons move up to make room.
onMounted(() => document.body.classList.add('has-bottom-bar'))
onBeforeUnmount(() => document.body.classList.remove('has-bottom-bar'))

function goToInquiry() {
  const target = document.getElementById('send-inquiry')
  if (!target) return
  target.scrollIntoView({ behavior: 'smooth', block: 'start' })
  target.querySelector<HTMLElement>('textarea, input, a, button')?.focus({ preventScroll: true })
}
</script>

<template>
  <main class="container">
    <RouterLink :to="propertiesPath" class="back">
      ← Back to Properties
    </RouterLink>

    <section v-if="loading" class="not-found" role="status">
      <h1>Loading property...</h1>
      <p>Please wait while we retrieve the listing.</p>
    </section>

    <section v-else-if="!property" class="not-found">
      <h1>Property Not Found</h1>
      <p>
        This listing may have been removed, rented out, or is no longer available.
      </p>
      <p v-if="error" class="error-message" role="alert">{{ error }}</p>
      <RouterLink :to="propertiesPath" class="browse-button">
        Browse Properties
      </RouterLink>
    </section>

    <template v-else>
      <div class="heading">
        <div>
          <span class="category">{{ property.type }}</span>
          <h1>{{ property.title }}</h1>
          <p class="location">{{ property.location }}</p>
          <div class="trust-row">
            <AvailabilityBadge :availability="property.availability" size="md" />
            <span class="listing-badge">{{ property.listingType }}</span>
            <VerifiedBadge v-if="property.publisher" :publisher="property.publisher" />
          </div>
        </div>

        <div class="price-block">
          <div class="price">
            {{ formatPrice(property.price) }}
            <small v-if="property.listingType === 'For Rent'">/ month</small>
            <span v-if="formatPricePerSqm(property.price, property.area)" class="per-sqm">
              {{ formatPricePerSqm(property.price, property.area) }}<template v-if="property.listingType === 'For Rent'"> per month</template>
            </span>
          </div>
          <SaveButton :property="property" variant="full" />
        </div>
      </div>

      <PropertyGallery
        :key="property.id"
        :images="property.images"
        :title="property.title"
      />

      <div class="content">
        <div class="main-details">
          <section class="panel">
            <h2>Property Overview</h2>
            <div class="specifications">
              <div>
                <span>Property Type</span>
                <strong>{{ property.type }}</strong>
              </div>
              <div>
                <span>Listing Type</span>
                <strong>{{ property.listingType }}</strong>
              </div>
              <div>
                <span>Floor / Lot Area</span>
                <strong>
                  {{ property.area > 0 ? `${property.area} sqm` : 'Not specified' }}
                </strong>
              </div>
              <div>
                <span>Barangay</span>
                <strong>{{ property.barangay || 'Not specified' }}</strong>
              </div>
            </div>
          </section>

          <section class="panel">
            <h2>About This Property</h2>
            <p>{{ property.description }}</p>
          </section>

          <section class="panel">
            <h2>Property Location</h2>
            <div class="location-info">
              <strong>{{ property.location }}</strong>
              <p>The map marker is based on the location provided by the publisher.</p>
            </div>
            <LocationMap
              v-if="property.latitude != null && property.longitude != null"
              :latitude="property.latitude"
              :longitude="property.longitude"
            />
            <div v-else class="map-placeholder">
              <span>Exact map pin not available</span>
              <p>This listing predates map pins. Search its listed area on OpenStreetMap.</p>
              <a :href="openStreetMapSearchUrl" target="_blank" rel="noopener noreferrer">Search this area</a>
            </div>
          </section>

          <div class="disclaimer">
            Property details are provided by the listing account. Verify
            information before making a transaction.
          </div>

          <ReportListing v-if="!isOwnListing" :property-id="property.id" class="report-row" />
        </div>

        <aside class="inquiry-sidebar">
          <PublisherContactCard
            v-if="property.publisher"
            :publisher="property.publisher"
            :property-title="property.title"
            :inquiry-target="canInquire ? 'send-inquiry' : undefined"
            class="publisher-card"
          />
          <div v-if="isOwnListing" class="inquiry-panel unavailable-panel" data-testid="own-listing">
            <h2>This is your listing</h2>
            <p>Buyers send their inquiries here. You'll find them, and can reply, in your workspace.</p>
            <RouterLink :to="ownListingPath" class="similar-link">Manage this listing →</RouterLink>
          </div>
          <div v-else-if="!canInquire" class="inquiry-panel unavailable-panel" role="status" data-testid="listing-unavailable">
            <h2>No longer available</h2>
            <p>
              This property is marked <strong>{{ AVAILABILITY_META[property.availability].label.toLowerCase() }}</strong>,
              so it no longer accepts inquiries. It stays visible for a short time so you know it was taken.
            </p>
            <RouterLink :to="similarListingsLink" class="similar-link">Browse similar listings →</RouterLink>
          </div>
          <div v-else id="send-inquiry" class="inquiry-panel">
            <p v-if="property.availability === 'reserved'" class="reserved-note" role="note">
              This property is reserved while an offer is being negotiated. You can still inquire in case it becomes available again.
            </p>
            <InquiryForm
              :key="property.id"
              :property-id="property.id"
              :property-title="property.title"
              :contact-name="property.contactName"
              :contact-role="property.contactRole"
            />
          </div>
        </aside>
      </div>

      <div class="mobile-actions" data-testid="mobile-actions">
        <div class="mobile-actions__price">
          <strong>{{ formatPrice(property.price) }}</strong>
          <small v-if="property.listingType === 'For Rent'">/ month</small>
        </div>
        <RouterLink v-if="isOwnListing" :to="ownListingPath" class="mobile-actions__inquire">Manage listing</RouterLink>
        <button v-else-if="canInquire" type="button" class="mobile-actions__inquire" @click="goToInquiry">Inquire now</button>
        <RouterLink v-else :to="similarListingsLink" class="mobile-actions__inquire">Similar listings</RouterLink>
      </div>
    </template>
  </main>
</template>

<style scoped>
.unavailable-panel h2 {
  margin: 0 0 8px;
  color: #142d4e;
  font-size: 19px;
}

.unavailable-panel p {
  margin: 0 0 14px;
  color: #475569;
  font-size: 14px;
  line-height: 1.6;
}

.similar-link {
  color: #1d4ed8;
  font-weight: 700;
  text-decoration: none;
}

.reserved-note {
  margin: 0 0 14px;
  padding: 10px 12px;
  border-radius: 9px;
  background: #fef3c7;
  color: #92400e;
  font-size: 13px;
  line-height: 1.5;
}

.trust-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}

.trust-row .listing-badge {
  margin-top: 0;
}

.report-row {
  margin-top: 18px;
}

.publisher-card {
  margin-bottom: 18px;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 45px 24px 90px;
}

/* BACK LINK */

.back {
  display: inline-block;
  color: #2563eb;
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
}

.back:hover {
  text-decoration: underline;
}

/* PROPERTY HEADING */

.heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 20px;
  margin: 35px 0 28px;
}

.category {
  color: #2563eb;
  font-size: 13px;
  font-weight: 700;
}

.heading h1 {
  font-size: clamp(29px, 4vw, 40px);
  color: #142d4e;
  letter-spacing: -1px;
  margin: 12px 0;
}

.location {
  color: #5e6d82;
  font-size: 14px;
}

.listing-badge {
  display: inline-block;
  margin-top: 10px;
  padding: 7px 12px;
  background: #eaf1fc;
  color: #2563eb;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 700;
}

.price-block {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
}

.price {
  color: #142d4e;
  font-size: 29px;
  font-weight: 800;
  white-space: nowrap;
}

.price small {
  color: #5e6d82;
  font-size: 13px;
  font-weight: 400;
}

.price .per-sqm {
  display: block;
  color: #5e6d82;
  font-size: 13px;
  font-weight: 500;
}

/* CONTENT LAYOUT */

.content {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(300px, 1fr);
  gap: 28px;
  margin-top: 35px;
  align-items: start;
}

.main-details {
  display: grid;
  gap: 22px;
}

/* PANELS */

.panel,
.inquiry-panel {
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 28px;
}

.panel h2 {
  color: #142d4e;
  font-size: 20px;
  margin: 0 0 25px;
}

.panel p {
  color: #5e6d82;
  font-size: 14px;
  line-height: 1.8;
}

/* PROPERTY SPECIFICATIONS */

.specifications {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 28px;
}

.specifications div {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.specifications span {
  color: #5e6d82;
  font-size: 13px;
}

.specifications strong {
  color: #142d4e;
  font-size: 15px;
}

/* LOCATION */

.location-info strong {
  color: #142d4e;
  font-size: 14px;
}

.location-info p {
  margin-top: 7px;
}

.map-placeholder {
  background: #f3f6fb;
  border: 1px dashed #cbd5e1;
  min-height: 180px;
  border-radius: 10px;
  margin-top: 20px;
  padding: 30px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.map-placeholder span {
  color: #142d4e;
  font-size: 15px;
  font-weight: 700;
}

.map-placeholder p {
  max-width: 250px;
  margin-bottom: 0;
  font-size: 12px;
}

.map-placeholder a {
  margin-top: 14px;
  color: #9a3412;
  font-size: 13px;
  font-weight: 700;
}

/* INQUIRY SIDEBAR */

.inquiry-sidebar {
  min-width: 0;
}

.inquiry-panel {
  position: sticky;
  top: 105px;
}

/* DISCLAIMER */

.disclaimer {
  padding: 18px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  color: #5e6d82;
  font-size: 12px;
  line-height: 1.7;
}

/* NOT FOUND */

.not-found {
  text-align: center;
  padding: 110px 0;
}

.not-found h1 {
  color: #142d4e;
}

.not-found p {
  color: #5e6d82;
  line-height: 1.7;
}

.browse-button {
  display: inline-block;
  margin-top: 20px;
  padding: 14px 24px;
  border-radius: 9px;
  background: #142d4e;
  color: white;
  text-decoration: none;
}

/* RESPONSIVE */

@media (max-width: 900px) {
  .content {
    grid-template-columns: 1fr;
  }

  .inquiry-panel {
    position: static;
  }
}

@media (max-width: 600px) {
  .heading {
    flex-direction: column;
    align-items: start;
  }

  .price {
    font-size: 25px;
  }

  .price-block {
    align-items: flex-start;
  }

  .specifications {
    grid-template-columns: 1fr;
    gap: 20px;
  }

  .panel,
  .inquiry-panel {
    padding: 20px;
  }
}

/* Bottom action bar: phones and small tablets only. */
.mobile-actions { display: none; }

@media (max-width: 900px) {
  .container { padding-bottom: calc(110px + env(safe-area-inset-bottom)); }

  .mobile-actions {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 1100;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 16px calc(10px + env(safe-area-inset-bottom));
    background: #ffffff;
    border-top: 1px solid #e2e8f0;
    box-shadow: 0 -6px 20px #0f172a14;
  }

  .mobile-actions__price { flex: 1; min-width: 0; color: #142d4e; line-height: 1.2; }
  .mobile-actions__price strong { display: block; font-size: 18px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .mobile-actions__price small { color: #5e6d82; font-size: 12px; }

  .mobile-actions__inquire {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 46px;
    padding: 0 18px;
    border: 0;
    border-radius: 10px;
    background: #1d4ed8;
    color: #ffffff;
    font: inherit;
    font-size: 15px;
    font-weight: 700;
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;
  }

  .back { display: inline-flex; align-items: center; min-height: 44px; font-size: 15px; }
}

.error-message {
  color: #b91c1c;
  overflow-wrap: anywhere;
}
</style>
