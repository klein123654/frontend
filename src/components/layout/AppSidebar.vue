
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'
import { useBrokerVerification } from '@/composables/useBrokerVerification'
import { useUnansweredInquiries } from '@/composables/useUnansweredInquiries'

type DashboardRole = 'buyer' | 'owner' | 'broker' | 'admin'

type NavigationIcon =
  | 'dashboard'
  | 'properties'
  | 'add'
  | 'inquiries'
  | 'users'
  | 'verify'
  | 'reports'
  | 'saved'
  | 'sent'

interface NavigationItem {
  label: string
  path: string
  icon: NavigationIcon
}

const props = withDefaults(
  defineProps<{
    role?: DashboardRole
  }>(),
  {
    role: 'owner'
  }
)

const route = useRoute()
const router = useRouter()
const { user, logout } = useAuth()
const { canManageListings } = useBrokerVerification(props.role === 'broker')
const mobileOpen = ref(false)
const { count: unansweredInquiries, refresh: refreshInquiryBadge } = useUnansweredInquiries()
const showsInquiryBadge = computed(() => props.role !== 'admin' && props.role !== 'buyer')

onMounted(() => {
  if (showsInquiryBadge.value) void refreshInquiryBadge()
})
// Re-check after leaving the inquiries page, where statuses may have changed.
watch(() => route.path, (_to, from) => {
  if (showsInquiryBadge.value && from?.endsWith('/inquiries')) void refreshInquiryBadge(true)
})
const initials = computed(() => user.value?.name?.trim().charAt(0).toUpperCase() || '?')
async function signOut() {
  await logout()
  await router.push('/login')
}

const roleTitle = computed(() => {
  switch (props.role) {
    case 'buyer':
      return 'Buyer Workspace'
    case 'broker':
      return 'Broker Workspace'
    case 'admin':
      return 'Admin Workspace'
    default:
      return 'Owner Workspace'
  }
})

const navigation = computed<NavigationItem[]>(() => {
  if (props.role === 'owner') {
    const base = '/owner'
    return [
      {
        label: 'Dashboard',
        path: `${base}/dashboard`,
        icon: 'dashboard'
      },
      {
        label: 'My Properties',
        path: `${base}/properties`,
        icon: 'properties'
      },
      {
        label: 'Add Property',
        path: `${base}/properties/create`,
        icon: 'add'
      },
      {
        label: 'Inquiries',
        path: `${base}/inquiries`,
        icon: 'inquiries'
      },
      { label: 'Public Profile', path: `${base}/profile`, icon: 'users' },
      { label: 'Browse Properties', path: '/properties', icon: 'properties' },
      { label: 'Saved Properties', path: '/buyer/saved-properties', icon: 'saved' },
      { label: 'Inquiries I Sent', path: '/buyer/inquiries', icon: 'sent' },
      { label: 'Report an Issue', path: '/report-issue', icon: 'reports' }
    ]
  }

  if (props.role === 'broker') {
    const brokerNavigation: NavigationItem[] = [
      { label: 'Dashboard', path: '/broker/dashboard', icon: 'dashboard' },
      { label: 'My Listings', path: '/broker/listings', icon: 'properties' },
      { label: 'Add Listing', path: '/broker/listings/create', icon: 'add' },
      { label: 'Inquiries', path: '/broker/inquiries', icon: 'inquiries' },
      { label: 'Profile & Contact', path: '/broker/profile', icon: 'users' },
      { label: 'Browse Properties', path: '/properties', icon: 'properties' },
      { label: 'Saved Properties', path: '/buyer/saved-properties', icon: 'saved' },
      { label: 'Inquiries I Sent', path: '/buyer/inquiries', icon: 'sent' },
      { label: 'Report an Issue', path: '/report-issue', icon: 'reports' }
    ]

    return brokerNavigation.filter((item) => item.path !== '/broker/listings/create' || canManageListings.value)
  }

  return [
    { label: 'Dashboard', path: '/admin/dashboard', icon: 'dashboard' },
    { label: 'Manage Properties', path: '/admin/properties', icon: 'properties' },
    { label: 'Manage Users', path: '/admin/users', icon: 'users' },
    { label: 'Verifications', path: '/admin/verifications', icon: 'verify' },
    { label: 'Account Applications', path: '/admin/publisher-applications', icon: 'verify' },
    { label: 'Inquiries', path: '/admin/inquiries', icon: 'inquiries' },
    { label: 'Reports', path: '/admin/reports', icon: 'reports' }
  ]
})

function isActive(path: string) {
  return route.path === path || route.path.startsWith(`${path}/`)
}

/** The page the user is on, shown in the phone menu bar. */
const currentPageLabel = computed(() => {
  const matches = navigation.value.filter((item) => isActive(item.path))
  return matches.sort((a, b) => b.path.length - a.path.length)[0]?.label ?? (route.path === '/account' ? 'Account settings' : '')
})

function closeMobile() {
  mobileOpen.value = false
}
</script>

<template>
  <div class="sidebar-layout">
    <!-- MOBILE MENU BUTTON -->
    <button
      class="mobile-sidebar-toggle"
      type="button"
      :aria-expanded="mobileOpen"
      aria-controls="dashboard-sidebar"
      @click="mobileOpen = !mobileOpen"
    >
      <span class="mobile-sidebar-toggle__icon" aria-hidden="true">
        {{ mobileOpen ? '✕' : '☰' }}
      </span>
      <span>Menu</span>
      <span v-if="currentPageLabel" class="mobile-sidebar-toggle__page">{{ currentPageLabel }}</span>
    </button>

    <!-- MOBILE OVERLAY -->
    <div
      v-if="mobileOpen"
      class="sidebar-overlay"
      @click="closeMobile"
    ></div>

    <!-- SIDEBAR -->
    <aside
      id="dashboard-sidebar"
      class="sidebar"
      :class="{ open: mobileOpen }"
    >
      <!-- WORKSPACE HEADING -->
      <div class="sidebar-heading">
        <span class="workspace-label">
          BUTUANSPACES
        </span>

        <h2>{{ roleTitle }}</h2>
        <p>Manage your workspace</p>
      </div>

      <div class="navigation-title">
        MAIN MENU
      </div>

      <!-- NAVIGATION -->
      <nav
        class="sidebar-navigation"
        aria-label="Dashboard navigation"
      >
        <RouterLink
          v-for="item in navigation"
          :key="item.path"
          :to="item.path"
          class="sidebar-link"
          :class="{ active: isActive(item.path) }"
          @click="closeMobile"
        >
          <span class="nav-icon" aria-hidden="true">
            <!-- DASHBOARD -->
            <svg
              v-if="item.icon === 'dashboard'"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
            >
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
            </svg>

            <!-- PROPERTIES -->
            <svg
              v-else-if="item.icon === 'properties'"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
            >
              <path
                d="M3 21V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v16"
              />
              <path d="M16 9h3a2 2 0 0 1 2 2v10" />
              <path d="M2 21h20" />
              <path d="M7 7h2M7 11h2M7 15h2M12 7h1M12 11h1" />
            </svg>

            <!-- ADD PROPERTY -->
            <svg
              v-else-if="item.icon === 'add'"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="M12 7v10M7 12h10" />
            </svg>

            <!-- INQUIRIES -->
            <svg
              v-else-if="item.icon === 'inquiries'"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
            >
              <path
                d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 12.5 3h.5a8.5 8.5 0 0 1 8 8v.5Z"
              />
            </svg>

            <!-- USERS -->
            <svg
              v-else-if="item.icon === 'users'"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
            >
              <circle cx="9" cy="8" r="4" />
              <path d="M2 21v-2a7 7 0 0 1 14 0v2" />
              <path d="M16 4a4 4 0 0 1 0 8" />
              <path d="M19 15a6 6 0 0 1 3 5" />
            </svg>

            <!-- VERIFICATIONS -->
            <svg
              v-else-if="item.icon === 'verify'"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
            >
              <path
                d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"
              />
              <path d="m9 12 2 2 4-4" />
            </svg>

            <!-- SAVED PROPERTIES -->
            <svg
              v-else-if="item.icon === 'saved'"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
            >
              <path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z" />
            </svg>

            <!-- INQUIRIES I SENT -->
            <svg
              v-else-if="item.icon === 'sent'"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
            >
              <path d="M22 2 11 13" />
              <path d="M22 2 15 22l-4-9-9-4 20-7Z" />
            </svg>

            <!-- REPORTS -->
            <svg
              v-else
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
            >
              <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
            </svg>
          </span>

          <span>{{ item.label }}</span>
          <span
            v-if="item.icon === 'inquiries' && showsInquiryBadge && unansweredInquiries > 0"
            class="nav-badge"
            :aria-label="`${unansweredInquiries} awaiting reply`"
          >{{ unansweredInquiries > 99 ? '99+' : unansweredInquiries }}</span>
        </RouterLink>
      </nav>

      <!-- BOTTOM ACCOUNT SECTION -->
      <div class="sidebar-bottom">
        <div class="account-profile">
          <div class="profile-avatar">
            {{ initials }}
          </div>

          <div class="profile-info">
            <strong>{{ user?.name || 'Account' }}</strong>
            <span>{{ roleTitle }}</span>
          </div>
        </div>

        <RouterLink to="/account" class="account-link" :class="{ active: route.path === '/account' }" @click="closeMobile">
          Account settings
        </RouterLink>

        <button class="sign-out" type="button" @click="signOut">Sign out</button>

        <RouterLink
          to="/"
          class="back-home"
          @click="closeMobile"
        >
          ← Back to Website
        </RouterLink>
      </div>
    </aside>

    <!-- MAIN PAGE CONTENT -->
    <div class="sidebar-content">
      <slot />
    </div>
  </div>
</template>

<style scoped>
/* ============================= */
/* MAIN DASHBOARD LAYOUT         */
/* ============================= */

.sidebar-layout {
  display: grid;
  grid-template-columns: 250px minmax(0, 1fr);
  min-height: 100vh;
  background: #f5f7fb;
}

/* ============================= */
/* FIXED DESKTOP SIDEBAR         */
/* ============================= */

.sidebar {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;

  width: 250px;
  height: 100vh;
  height: 100dvh;

  z-index: 100;
  box-sizing: border-box;

  display: flex;
  flex-direction: column;

  background: #ffffff;
  border-right: 1px solid #e2e8f0;
  padding: 30px 16px 24px;

  overflow-y: auto;
  overscroll-behavior: contain;
}

/* ============================= */
/* SIDEBAR HEADING               */
/* ============================= */

.sidebar-heading {
  padding: 0 14px 30px;
  border-bottom: 1px solid #e2e8f0;
}

.workspace-label {
  color: #2563eb;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.5px;
}

.sidebar-heading h2 {
  color: #142d4e;
  font-size: 19px;
  letter-spacing: -0.4px;
  margin: 10px 0 6px;
}

.sidebar-heading p {
  color: #5f6b7a;
  font-size: 12px;
  margin: 0;
}

/* ============================= */
/* NAVIGATION                    */
/* ============================= */

.navigation-title {
  padding: 28px 14px 12px;
  color: #5f6b7a;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.3px;
}

.sidebar-navigation {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sidebar-link {
  display: flex;
  align-items: center;
  gap: 12px;

  padding: 13px 14px;

  color: #5e6d82;
  border-radius: 9px;
  text-decoration: none;

  font-size: 13px;
  font-weight: 600;

  transition:
    background 0.2s,
    color 0.2s;
}

.sidebar-link:hover {
  background: #f1f5f9;
  color: #142d4e;
}

.sidebar-link.active {
  background: #eaf1fc;
  color: #2563eb;
}

/* ============================= */
/* NAVIGATION ICONS              */
/* ============================= */

.nav-icon {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

.nav-icon svg {
  width: 19px;
  height: 19px;

  stroke-linecap: round;
  stroke-linejoin: round;
}

/* ============================= */
/* ACCOUNT PROFILE               */
/* ============================= */

.sidebar-bottom {
  margin-top: auto;
  padding: 28px 12px 0;
}

.account-profile {
  display: flex;
  align-items: center;
  gap: 11px;

  padding: 15px 0;
  border-top: 1px solid #e2e8f0;
}

.profile-avatar {
  display: grid;
  place-items: center;

  width: 39px;
  height: 39px;
  flex-shrink: 0;

  border-radius: 50%;
  color: #142d4e;
  background: #eaf1fc;

  font-size: 14px;
  font-weight: 800;
}

.profile-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.nav-badge {
  min-width: 20px;
  margin-left: auto;
  padding: 1px 7px;
  border-radius: 999px;
  background: #dc2626;
  color: #fff;
  font-size: 11px;
  font-weight: 800;
  line-height: 18px;
  text-align: center;
}

.account-link {
  display: block;
  margin-bottom: 8px;
  padding: 10px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  color: #142d4e;
  background: #fff;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
}

.account-link:hover,
.account-link.active {
  border-color: #bfdbfe;
  background: #eff6ff;
  color: #1d4ed8;
}

.sign-out {
  width: 100%;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 10px 12px;
  color: #475569;
  background: #fff;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.profile-info strong {
  color: #142d4e;
  font-size: 12px;
}

.profile-info span {
  color: #5f6b7a;
  font-size: 11px;
}

.back-home {
  display: block;
  padding: 14px 0;

  color: #5e6d82;
  text-decoration: none;

  font-size: 12px;
  font-weight: 600;
}

.back-home:hover {
  color: #2563eb;
}

/* ============================= */
/* MAIN CONTENT                  */
/* ============================= */

.sidebar-content {
  grid-column: 2;
  min-width: 0;
  padding: 36px;
}

/* ============================= */
/* HIDDEN MOBILE ELEMENTS        */
/* ============================= */

.mobile-sidebar-toggle,
.sidebar-overlay {
  display: none;
}

/* ============================= */
/* SMALL DESKTOP                 */
/* ============================= */

@media (max-width: 1000px) {
  .sidebar-layout {
    grid-template-columns: 220px minmax(0, 1fr);
  }

  .sidebar {
    width: 220px;
  }

  .sidebar-content {
    padding: 26px;
  }
}

/* ============================= */
/* MOBILE LAYOUT                 */
/* ============================= */

@media (max-width: 760px) {
  .sidebar-layout {
    display: block;
    position: relative;
  }

  /* MOBILE MENU BUTTON */

  .mobile-sidebar-toggle {
    display: flex;
    align-items: center;
    gap: 10px;

    position: sticky;
    top: 0;
    z-index: 150;

    width: 100%;
    min-height: 52px;
    padding: 10px 16px;

    background: #ffffff;
    color: #142d4e;

    border: none;
    border-bottom: 1px solid #e2e8f0;

    text-align: left;
    font-size: 15px;
    font-weight: 700;

    cursor: pointer;
  }

  .mobile-sidebar-toggle__icon {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 8px;
    background: #eaf1fc;
    font-size: 18px;
  }

  .mobile-sidebar-toggle__page {
    margin-left: auto;
    overflow: hidden;
    color: #5e6d82;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* MOBILE SLIDE-OUT SIDEBAR */

  .sidebar {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;

    width: min(280px, 85vw);

    height: 100vh;
    height: 100dvh;

    z-index: 202;

    transform: translateX(-105%);
    transition: transform 0.25s ease;
  }

  .sidebar.open {
    transform: translateX(0);
  }

  /* MOBILE OVERLAY */

  .sidebar-overlay {
    display: block;
    position: fixed;

    inset: 0;
    z-index: 201;

    background: rgba(15, 23, 42, 0.45);
  }

  /* MOBILE MAIN CONTENT */

  .sidebar-content {
    /* Room at the bottom so the help robot button never covers the last item. */
    padding: 22px 16px calc(100px + env(safe-area-inset-bottom));
  }
}
</style>
