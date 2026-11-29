
<script setup lang="ts">
import { computed } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { useAuth } from '@/composables/useAuth'

import AppNavbar from '@/components/layout/AppNavbar.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import ServerWakeNotice from '@/components/common/ServerWakeNotice.vue'
import AccountNotices from '@/components/common/AccountNotices.vue'
import SavedNotice from '@/components/common/SavedNotice.vue'
import HelpAssistant from '@/components/assistant/HelpAssistant.vue'

const route = useRoute()
const { user } = useAuth()

// Publisher and admin workspaces use their own sidebar navigation.
// Buyers keep the storefront navigation while using their account pages.
const isDashboardRoute = computed(() =>
  ['/owner', '/broker', '/admin'].some(
    (prefix) =>
      route.path === prefix ||
      route.path.startsWith(`${prefix}/`)
  ) ||
  // Account settings sit inside the workspace sidebar for publishers and admins.
  (route.path === '/account' && Boolean(user.value) && user.value?.role !== 'buyer')
)
</script>

<template>
  <AccountNotices />
  <AppNavbar v-if="!isDashboardRoute" />

  <RouterView />

  <AppFooter v-if="!isDashboardRoute" />

  <ServerWakeNotice />
  <SavedNotice />
  <HelpAssistant />
</template>

<style>
* {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

body {
  margin: 0;
  font-family: Inter, Arial, sans-serif;
  color: #142d4e;
  background: white;
}

button,
input,
select {
  font-family: inherit;
}

html {
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
}

a, button, summary, [role='button'] {
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}

/* Phones: 16px form text stops iOS from zooming into fields. */
@media (max-width: 768px) {
  input:not([type='checkbox']):not([type='radio']):not([type='range']),
  select,
  textarea {
    font-size: 16px !important;
  }
}

/* Bigger map zoom buttons on touch screens. */
@media (max-width: 768px) {
  .leaflet-touch .leaflet-bar a { width: 40px; height: 40px; line-height: 40px; font-size: 20px; }
}

/* Phones: small links and buttons get full-size tap targets.
   Selectors are doubled up so they win over each page's scoped styles. */
@media (max-width: 760px) {
  a.back.back, a.back-link.back-link, .report__toggle.report__toggle,
  .account-link.account-link, .kpi__hint.kpi__hint {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
  }
  .kpi__hint.kpi__hint { font-size: 13px; }
  .ai-titles__button.ai-titles__button, .ai-assist__primary.ai-assist__primary,
  .account-button.account-button, .attention .chip.chip {
    min-height: 44px;
  }
  .admin-workspace td button, .admin-workspace td a {
    min-height: 44px;
  }
}

/* A bottom sheet is open: freeze the page behind it and hide the help robot. */
body.sheet-open { overflow: hidden; }
body.sheet-open .help-assistant { display: none; }

/* Pages with a bottom action bar on phones: lift floating elements above it. */
@media (max-width: 900px) {
  body.has-bottom-bar .help-assistant { bottom: calc(84px + env(safe-area-inset-bottom)); }
  body.has-bottom-bar .saved-notice-region { bottom: calc(150px + env(safe-area-inset-bottom)); }
}

/* The chat window sits higher above a bottom bar, so it must be shorter to keep its header on screen. */
@media (max-width: 640px) {
  body.has-bottom-bar #charles-panel { height: calc(100dvh - 180px - env(safe-area-inset-bottom)); }
}
</style>
