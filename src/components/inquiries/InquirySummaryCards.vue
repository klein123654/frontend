<script setup lang="ts">
import { computed } from 'vue'
import { CheckCircle2, Clock3, Mail, MessageSquare } from '@lucide/vue'
import { countInquiriesByStatus, type OwnerInquiry } from '@/data/owner/ownerInquiries'

const props = defineProps<{
  inquiries: Pick<OwnerInquiry, 'status'>[]
}>()

const counts = computed(() => countInquiriesByStatus(props.inquiries))
</script>

<template>
  <div class="summary-grid">
    <div class="summary-card">
      <div class="summary-icon">
        <MessageSquare :size="21" />
      </div>
      <div class="summary-content">
        <span>Total Inquiries</span>
        <strong>{{ inquiries.length }}</strong>
      </div>
    </div>

    <div class="summary-card">
      <div class="summary-icon new-icon">
        <Mail :size="21" />
      </div>
      <div class="summary-content">
        <span>New</span>
        <strong>{{ counts.New }}</strong>
      </div>
    </div>

    <div class="summary-card">
      <div class="summary-icon progress-icon">
        <Clock3 :size="21" />
      </div>
      <div class="summary-content">
        <span>In Progress</span>
        <strong>{{ counts['In Progress'] }}</strong>
      </div>
    </div>

    <div class="summary-card">
      <div class="summary-icon closed-icon">
        <CheckCircle2 :size="21" />
      </div>
      <div class="summary-content">
        <span>Resolved</span>
        <strong>{{ counts.Resolved }}</strong>
      </div>
    </div>
  </div>
</template>

<style scoped>
.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 28px;
}

.summary-card {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  padding: 18px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #ffffff;
}

.summary-icon {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  flex: none;
  border-radius: 11px;
  background: #eaf1fc;
  color: #2563eb;
}

.new-icon { background: #eff6ff; color: #1d4ed8; }
.progress-icon { background: #fef3c7; color: #b45309; }
.closed-icon { background: #dcfce7; color: #15803d; }

.summary-content { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.summary-content span { color: #5e6d82; font-size: 13px; }
.summary-content strong { color: #142d4e; font-size: 24px; line-height: 1.1; }

@media (max-width: 1100px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 480px) {
  .summary-grid { gap: 10px; margin-bottom: 20px; }
  .summary-card { flex-direction: column; align-items: flex-start; gap: 10px; padding: 14px; }
  .summary-icon { width: 38px; height: 38px; }
}
</style>
