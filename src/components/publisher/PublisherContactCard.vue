<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { Mail, MessageCircle, Phone, Send } from '@lucide/vue'
import VerifiedBadge from './VerifiedBadge.vue'
import BrokerCredentialsSummary from './BrokerCredentialsSummary.vue'
import type { Publisher } from '@/types/property'

const props = defineProps<{
  publisher: Publisher
  propertyTitle: string
  /** id of the inquiry form on the page; when set, "Send an inquiry" is the main action. */
  inquiryTarget?: string
}>()

function goToInquiry() {
  if (!props.inquiryTarget) return
  const target = document.getElementById(props.inquiryTarget)
  if (!target) return
  target.scrollIntoView({ behavior: 'smooth', block: 'start' })
  target.querySelector<HTMLElement>('input, textarea, a, button')?.focus({ preventScroll: true })
}

const hasDirectContact = computed(() =>
  Object.values(props.publisher.contact).some(Boolean),
)

const broker = computed(() => (props.publisher.role === 'broker' ? props.publisher.broker ?? null : null))

const emailLink = computed(() => {
  const email = props.publisher.contact.email
  if (!email) return null
  const subject = encodeURIComponent(`Inquiry: ${props.propertyTitle} (ButuanSpaces)`)
  return `mailto:${email}?subject=${subject}`
})
</script>

<template>
  <section class="contact-card" aria-labelledby="publisher-contact-heading">
    <p class="contact-card__eyebrow">Listed by</p>
    <h2 id="publisher-contact-heading">{{ publisher.name }}</h2>
    <VerifiedBadge :publisher="publisher" />

    <BrokerCredentialsSummary v-if="broker" :broker="broker" />
    <p v-else-if="publisher.role === 'owner'" class="contact-card__agency" data-testid="owner-direct">
      Listed directly by the owner. No broker is involved.
    </p>

    <button v-if="inquiryTarget" type="button" class="contact-card__button contact-card__button--primary contact-card__inquire" @click="goToInquiry">
      <Send :size="17" aria-hidden="true" />
      Send an inquiry
    </button>
    <p v-if="inquiryTarget" class="contact-card__hint">Inquiries are kept in your account so you can follow up.</p>

    <p v-if="hasDirectContact && inquiryTarget" class="contact-card__or">Or contact directly</p>
    <div v-if="hasDirectContact" class="contact-card__actions" :class="{ 'contact-card__actions--secondary': inquiryTarget }">
      <a v-if="publisher.contact.phone" :href="`tel:${publisher.contact.phone}`" class="contact-card__button" :class="{ 'contact-card__button--primary': !inquiryTarget }">
        <Phone :size="17" aria-hidden="true" />
        Call {{ publisher.contact.phone }}
      </a>
      <a v-if="publisher.contact.messengerUrl" :href="publisher.contact.messengerUrl" target="_blank" rel="noopener noreferrer" class="contact-card__button">
        <MessageCircle :size="17" aria-hidden="true" />
        Messenger
      </a>
      <a v-if="publisher.contact.viberUrl" :href="publisher.contact.viberUrl" class="contact-card__button">
        <Phone :size="17" aria-hidden="true" />
        Viber
      </a>
      <a v-if="emailLink" :href="emailLink" class="contact-card__button">
        <Mail :size="17" aria-hidden="true" />
        Email
      </a>
    </div>
    <p v-else-if="!inquiryTarget" class="contact-card__note">
      This publisher hasn’t added direct contact details. Send a message with the form below.
    </p>

    <RouterLink :to="`/publishers/${publisher.id}`" class="contact-card__profile">
      View profile and other listings →
    </RouterLink>
  </section>
</template>

<style scoped>
.contact-card {
  display: grid;
  gap: 10px;
  justify-items: start;
  padding: 22px;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  background: #ffffff;
}

.contact-card__eyebrow {
  margin: 0;
  color: #5e6d82;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.6px;
  text-transform: uppercase;
}

h2 {
  margin: 0;
  color: #142d4e;
  font-size: 20px;
}

.contact-card__agency {
  margin: 0;
  color: #334155;
  font-size: 14px;
}

.contact-card__actions {
  display: grid;
  gap: 8px;
  width: 100%;
  margin-top: 4px;
}

.contact-card__button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 10px 14px;
  border: 1px solid #cbd5e1;
  border-radius: 9px;
  color: #142d4e;
  font-weight: 700;
  text-decoration: none;
}

.contact-card__button:hover {
  border-color: #1d4ed8;
  color: #1d4ed8;
}

.contact-card__button--primary {
  border-color: #1d4ed8;
  background: #1d4ed8;
  color: #ffffff;
}

.contact-card__button--primary:hover {
  background: #1e40af;
  color: #ffffff;
}

.contact-card__inquire {
  width: 100%;
  margin-top: 4px;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.contact-card__hint {
  margin: 0;
  color: #475569;
  font-size: 13px;
}

.contact-card__or {
  margin: 6px 0 0;
  color: #5e6d82;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.6px;
  text-transform: uppercase;
}

.contact-card__actions--secondary {
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  margin-top: 0;
}

.contact-card__actions--secondary .contact-card__button {
  min-height: 40px;
  padding: 8px 10px;
  font-size: 13px;
  font-weight: 600;
}

.contact-card__note {
  margin: 0;
  color: #475569;
  font-size: 14px;
}

.contact-card__profile {
  color: #1d4ed8;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
}
</style>
