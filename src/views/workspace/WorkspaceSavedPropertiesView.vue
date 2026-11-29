<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import BuyerSavedPropertiesView from '@/views/buyer/BuyerSavedPropertiesView.vue'

/** The same page as on the website, shown inside the owner or broker workspace. */
const route = useRoute()
const role = computed(() => (route.path.startsWith('/broker/') ? 'broker' : 'owner'))
</script>

<template>
  <AppSidebar :role="role">
    <BuyerSavedPropertiesView workspace />
  </AppSidebar>
</template>
