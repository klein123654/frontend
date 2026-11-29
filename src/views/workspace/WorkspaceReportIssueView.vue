<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import ReportIssueView from '@/views/public/ReportIssueView.vue'

/** The same page as on the website, shown inside the owner or broker workspace. */
const route = useRoute()
const role = computed(() => (route.path.startsWith('/broker/') ? 'broker' : 'owner'))
</script>

<template>
  <AppSidebar :role="role">
    <ReportIssueView workspace />
  </AppSidebar>
</template>
