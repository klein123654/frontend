<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import CharlesRobot from './CharlesRobot.vue'
import { useAuth } from '@/composables/useAuth'
import { askAssistant, type AssistantLink, type AssistantTurn } from '@/services/assistantService'
import { ApiRequestError } from '@/services/api'

interface ChatMessage extends AssistantTurn {
  links?: AssistantLink[]
  /** Written help answer used while the AI was unavailable. */
  fallback?: boolean
  /** Shown to the user but not sent back to the server. */
  local?: boolean
}

const STORAGE_KEY = 'butuanspaces_charles_chat'
const MAX_LENGTH = 1000

const emit = defineEmits<{ close: [] }>()
const route = useRoute()
const { user } = useAuth()

const greeting: ChatMessage = {
  role: 'assistant',
  local: true,
  content: "Hi! I'm Charles, your ButuanSpaces helper 🤖 Ask me anything about finding, saving or listing commercial spaces, or if something on the site confuses you. Pwede ka rin magtanong sa Filipino o Bisaya!",
}

const messages = ref<ChatMessage[]>(restore())
const draft = ref('')
const thinking = ref(false)
const log = ref<HTMLElement | null>(null)
const input = ref<HTMLTextAreaElement | null>(null)

const suggestions = computed(() => {
  const role = user.value?.role
  if (role === 'owner' || role === 'broker') {
    return ['How do I add a property?', 'Why is my listing still pending?', 'How do I mark a listing as rented?', 'How do I reply to inquiries?']
  }
  if (role === 'admin') {
    return ['How are listings reviewed?', 'How do brokers get verified?', 'What happens when someone reports a listing?']
  }
  const onProperty = route.path.startsWith('/properties/')
  return [
    onProperty ? 'How do I contact this publisher?' : 'How do I find a warehouse?',
    'How do I save a property?',
    'Is it safe to pay a reservation fee?',
    user.value ? 'How can I list my own property?' : 'How do I create an account?',
  ]
})

function restore(): ChatMessage[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null') as ChatMessage[] | null
    if (Array.isArray(saved) && saved.length) return saved
  } catch {
    // Start a fresh chat.
  }
  return [greeting]
}

function persist() {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.value.slice(-30)))
  } catch {
    // The chat still works; it just won't survive a reload.
  }
}

async function scrollToEnd() {
  await nextTick()
  if (log.value) log.value.scrollTop = log.value.scrollHeight
}

async function send(text = draft.value) {
  const content = text.trim().slice(0, MAX_LENGTH)
  if (!content || thinking.value) return
  messages.value.push({ role: 'user', content })
  draft.value = ''
  thinking.value = true
  void scrollToEnd()

  try {
    const history = messages.value.filter((m) => !m.local).map(({ role, content: c }) => ({ role, content: c }))
    const response = await askAssistant(history, route.fullPath)
    messages.value.push({ role: 'assistant', content: response.reply, links: response.links, fallback: !response.ai_written })
  } catch (cause) {
    const tooMany = cause instanceof ApiRequestError && cause.status === 429
    const guestLimit = cause instanceof ApiRequestError && cause.status === 429 && cause.type === 'guest_limit'
    const back = encodeURIComponent(route.fullPath)
    messages.value.push({
      role: 'assistant',
      local: true,
      content: guestLimit
        ? "You've reached today's chat limit for visitors. Sign in or create a free account and I can keep helping you!"
        : tooMany
          ? "Whoa, that's a lot of questions at once! Please wait a minute and ask me again."
          : "Oops, I couldn't reach the server just now. Please check your connection and try again. If the site isn't working, you can use Report an Issue.",
      links: guestLimit
        ? [{ label: 'Log in', path: `/login?redirect=${back}` }, { label: 'Create an account', path: `/register?redirect=${back}` }]
        : tooMany ? [] : [{ label: 'Report an issue', path: '/report-issue' }],
    })
  } finally {
    thinking.value = false
    persist()
    void scrollToEnd()
    input.value?.focus()
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    void send()
  }
}

function restart() {
  messages.value = [greeting]
  persist()
  input.value?.focus()
}

function onEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') emit('close')
}

// Following a suggested link closes the chat so the page is visible.
watch(() => route.fullPath, (to, from) => {
  if (to !== from && window.matchMedia('(max-width: 640px)').matches) emit('close')
})

onMounted(() => {
  document.addEventListener('keydown', onEscape)
  input.value?.focus()
  void scrollToEnd()
})

onBeforeUnmount(() => document.removeEventListener('keydown', onEscape))
</script>

<template>
  <section id="charles-panel" class="panel" role="dialog" aria-modal="false" aria-labelledby="charles-title" data-testid="charles-panel">
    <header class="panel__header">
      <span class="panel__avatar"><CharlesRobot :size="40" :mood="thinking ? 'thinking' : 'happy'" /></span>
      <div class="panel__heading">
        <h2 id="charles-title">Charles</h2>
        <p>Your ButuanSpaces helper</p>
      </div>
      <button type="button" class="panel__restart" @click="restart">Start over</button>
      <button type="button" class="panel__close" aria-label="Close the help chat" @click="emit('close')">×</button>
    </header>

    <div ref="log" class="panel__log" role="log" aria-live="polite" aria-label="Conversation with Charles">
      <div v-for="(message, index) in messages" :key="index" class="msg" :class="`msg--${message.role}`">
        <span v-if="message.role === 'assistant'" class="msg__avatar"><CharlesRobot :size="28" /></span>
        <div class="msg__body">
          <p class="msg__bubble">{{ message.content }}</p>
          <div v-if="message.links?.length" class="msg__links">
            <RouterLink v-for="link in message.links" :key="link.path" :to="link.path" class="msg__link">{{ link.label }} →</RouterLink>
          </div>
          <small v-if="message.fallback" class="msg__note">Quick help answer (the AI is resting right now)</small>
        </div>
      </div>

      <div v-if="thinking" class="msg msg--assistant" data-testid="charles-thinking">
        <span class="msg__avatar"><CharlesRobot :size="28" mood="thinking" /></span>
        <p class="msg__bubble msg__typing" aria-label="Charles is typing"><span></span><span></span><span></span></p>
      </div>

      <div v-if="messages.length === 1 && !thinking" class="chips" aria-label="Suggested questions">
        <button v-for="question in suggestions" :key="question" type="button" class="chip" @click="send(question)">{{ question }}</button>
      </div>
    </div>

    <form class="panel__form" @submit.prevent="send()">
      <label for="charles-input" class="sr-only">Ask Charles a question</label>
      <textarea
        id="charles-input"
        ref="input"
        v-model="draft"
        rows="1"
        :maxlength="MAX_LENGTH"
        placeholder="Type your question…"
        @keydown="onKeydown"
      ></textarea>
      <button type="submit" class="panel__send" :disabled="!draft.trim() || thinking" aria-label="Send">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 11.5 21 3l-8.5 18-2.2-7.3L3 11.5Z" fill="currentColor" /></svg>
      </button>
    </form>
    <p class="panel__disclaimer">Charles is an AI helper and can make mistakes. Never share passwords or payment details in chat.</p>
  </section>
</template>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  width: min(380px, calc(100vw - 28px));
  height: min(540px, calc(100dvh - 170px));
  overflow: hidden;
  border: 1px solid #dbe3ee;
  border-radius: 20px;
  background: #ffffff;
  box-shadow: 0 24px 60px #142d4e40;
  animation: panel-in .22s ease-out;
}

@keyframes panel-in { from { opacity: 0; transform: translateY(12px) scale(.98); } }

.panel__header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 12px 12px 14px;
  background: linear-gradient(135deg, #142d4e, #1e40af);
  color: #ffffff;
}

.panel__avatar { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: #dbeafe; flex: none; }
.panel__heading { flex: 1; min-width: 0; }
.panel__heading h2 { margin: 0; font-size: 17px; color: #ffffff; }
.panel__heading p { margin: 2px 0 0; font-size: 12px; color: #c7d7f5; }
.panel__restart { border: 1px solid #ffffff55; border-radius: 999px; background: transparent; color: #ffffff; font: inherit; font-size: 12px; padding: 5px 10px; cursor: pointer; }
.panel__close { border: 0; background: transparent; color: #ffffff; font-size: 26px; line-height: 1; padding: 2px 6px; cursor: pointer; }
.panel__restart:focus-visible, .panel__close:focus-visible { outline: 2px solid #ffffff; outline-offset: 2px; }

.panel__log { flex: 1; overflow-y: auto; padding: 16px 14px 8px; background: #f6f8fb; display: flex; flex-direction: column; gap: 12px; }

.msg { display: flex; gap: 8px; align-items: flex-end; }
.msg--user { justify-content: flex-end; }
.msg__avatar { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: #dbeafe; flex: none; }
.msg__body { display: flex; flex-direction: column; gap: 6px; max-width: 82%; min-width: 0; }
.msg--user .msg__body { align-items: flex-end; }
.msg__bubble { margin: 0; padding: 10px 13px; border-radius: 16px 16px 16px 4px; background: #ffffff; border: 1px solid #e2e8f0; color: #1e293b; font-size: 14px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
.msg--user .msg__bubble { border-radius: 16px 16px 4px 16px; background: #2563eb; border-color: #2563eb; color: #ffffff; }
.msg__links { display: flex; flex-wrap: wrap; gap: 6px; }
.msg__link { padding: 6px 11px; border-radius: 999px; background: #eaf1ff; color: #1d4ed8; font-size: 13px; font-weight: 700; text-decoration: none; }
.msg__link:hover { background: #dbeafe; }
.msg__note { color: #64748b; font-size: 11px; }

.msg__typing { display: flex; gap: 5px; align-items: center; min-height: 40px; }
.msg__typing span { width: 7px; height: 7px; border-radius: 50%; background: #94a3b8; animation: typing 1.1s infinite ease-in-out; }
.msg__typing span:nth-child(2) { animation-delay: .15s; }
.msg__typing span:nth-child(3) { animation-delay: .3s; }
@keyframes typing { 0%, 60%, 100% { transform: translateY(0); opacity: .5; } 30% { transform: translateY(-4px); opacity: 1; } }

.chips { display: flex; flex-wrap: wrap; gap: 7px; padding-left: 42px; }
.chip { border: 1px solid #bfd3f8; border-radius: 999px; background: #ffffff; color: #1d4ed8; font: inherit; font-size: 13px; font-weight: 600; padding: 7px 12px; cursor: pointer; text-align: left; }
.chip:hover { background: #eaf1ff; }

.panel__form { display: flex; gap: 8px; align-items: flex-end; padding: 10px 12px 6px; border-top: 1px solid #e2e8f0; }
.panel__form textarea { flex: 1; min-height: 44px; max-height: 120px; resize: none; padding: 11px 12px; border: 1px solid #cbd5e1; border-radius: 12px; font: inherit; font-size: 14px; field-sizing: content; }
.panel__form textarea:focus { outline: 2px solid #2563eb; outline-offset: 0; border-color: transparent; }
.panel__send { display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 12px; background: #2563eb; color: #ffffff; cursor: pointer; flex: none; }
.panel__send:disabled { background: #94a3b8; cursor: not-allowed; }
.panel__disclaimer { margin: 0; padding: 0 12px 10px; color: #64748b; font-size: 11px; line-height: 1.4; }

.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

@media (max-width: 640px) {
  .panel { width: calc(100vw - 28px); height: calc(100dvh - 100px); }
}

@media (prefers-reduced-motion: reduce) {
  .panel, .msg__typing span { animation: none; }
}
</style>
