<template>
  <div class="chat-box">
    <div
      ref="scrollContainer"
      class="messages-area"
      role="log"
      aria-live="polite"
      aria-label="Lobby chat messages"
    >
      <p v-if="channelStore.messages.length === 0" class="chat-empty">
        No messages yet. Say hi!
      </p>
      <div
        v-for="msg in channelStore.messages"
        :key="msg.id"
        :class="['chat-row', { 'system-msg': msg.isSystem }]"
      >
        <template v-if="!msg.isSystem">
          <span class="chat-user">{{ msg.username }}</span>
          <span class="chat-text">{{ msg.text }}</span>
        </template>
        <span v-else class="chat-system-text">{{ msg.text }}</span>
      </div>
    </div>

    <form class="chat-footer" @submit.prevent="handleSend">
      <input
        v-model="chatInput"
        type="text"
        class="chat-input"
        placeholder="Type a message…"
        aria-label="Chat message"
        :maxlength="MAX_LENGTH"
        autocomplete="off"
        enterkeyhint="send"
      />
      <button
        type="submit"
        class="send-btn"
        data-sfx="click"
        :disabled="chatInput.trim() === ''"
      >
        <Icon icon="pixel:play-solid" aria-hidden="true" />
        <span>SEND</span>
      </button>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick, watch } from "vue";
import { Icon } from "@iconify/vue";
import { useSoundStore } from "@/stores/sound";
import { useChannelStore } from "@/stores/channel";

const MAX_LENGTH = 140;
const SEND_COOLDOWN_MS = 800;

const channelStore = useChannelStore();
const soundStore = useSoundStore();
const chatInput = ref("");
const scrollContainer = ref<HTMLElement | null>(null);
let lastSentAt = 0;

const scrollToBottom = async () => {
  await nextTick();
  if (scrollContainer.value) {
    scrollContainer.value.scrollTop = scrollContainer.value.scrollHeight;
  }
};

const handleSend = () => {
  const text = chatInput.value.trim().slice(0, MAX_LENGTH);
  if (text === "") return;
  const now = Date.now();
  if (now - lastSentAt < SEND_COOLDOWN_MS) return;
  lastSentAt = now;
  channelStore.sendChatMessage(text);
  chatInput.value = "";
};

watch(
  () => channelStore.messages.length,
  () => {
    soundStore.playSound("pop");
    void scrollToBottom();
  },
);

onMounted(() => {
  void scrollToBottom();
});
</script>

<style scoped>
.chat-box {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 220px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.04);
}

.messages-area {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
  min-height: 0;
  padding: 12px;
  overflow-y: auto;
}

.chat-empty {
  margin: auto;
  color: rgba(255, 255, 255, 0.4);
  font-size: 13px;
  text-align: center;
}

.chat-row {
  font-size: 13px;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.chat-user {
  margin-right: 8px;
  color: #fff;
  font-weight: 800;
}

.chat-text {
  color: rgba(255, 255, 255, 0.8);
}

.system-msg {
  padding: 2px 0;
}

.chat-system-text {
  color: rgba(255, 255, 255, 0.45);
  font-size: 12px;
  font-style: italic;
}

.chat-footer {
  display: flex;
  gap: 8px;
  padding: 8px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.chat-input {
  flex: 1;
  min-width: 0;
  min-height: 40px;
  padding: 0 12px;
  border: 2px solid rgba(255, 255, 255, 0.18);
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.25);
  color: #fff;
  font-family: inherit;
  font-size: 14px;
}

.chat-input::placeholder {
  color: rgba(255, 255, 255, 0.45);
}

.chat-input:focus-visible,
.send-btn:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

.send-btn {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 40px;
  padding: 0 14px;
  border: 2px solid var(--primary);
  border-radius: 6px;
  background: var(--primary);
  color: #fff;
  font-family: inherit;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.08em;
  cursor: pointer;
  transition: filter 0.2s;
}

.send-btn:hover:not(:disabled) {
  filter: brightness(1.1);
}

.send-btn:disabled {
  border-color: rgba(255, 255, 255, 0.18);
  background: rgba(0, 0, 0, 0.25);
  color: rgba(255, 255, 255, 0.4);
  cursor: default;
}

.messages-area::-webkit-scrollbar {
  width: 4px;
}

.messages-area::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.2);
}

@media (max-width: 768px) {
  .chat-box {
    height: 200px;
  }

  /* 16px avoids the iOS zoom on focus */
  .chat-input {
    font-size: 16px;
  }
}
</style>