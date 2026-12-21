<template>
  <div class="chat-bar" :class="{ 'is-open': open }">
    <section
      v-if="open"
      id="chat-bar-panel"
      class="chat-panel"
      role="dialog"
      aria-label="Chat"
      @keydown.esc.stop="close"
    >
      <header class="chat-panel-head">
        <h2>CHAT</h2>
        <button type="button" class="icon-btn" aria-label="Close chat" @click="close">
          <Icon icon="pixel:window-close-solid" aria-hidden="true" />
        </button>
      </header>
      <LobbyChat ref="chatRef" />
    </section>

    <button
      type="button"
      class="chat-toggle"
      :aria-expanded="open"
      aria-controls="chat-bar-panel"
      :aria-label="unreadCount > 0 ? `Chat, ${unreadCount} unread messages` : 'Chat'"
      @click="toggle"
    >
      <Icon icon="pixel:comment-dots-solid" aria-hidden="true" />
      <span v-if="unreadCount > 0" class="unread-badge" aria-hidden="true">{{ unreadLabel }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { Icon } from "@iconify/vue";
import LobbyChat from "@/components/game-ui/LobbyChat.vue";
import { useChannelStore } from "@/stores/channel";
import { useSoundStore } from "@/stores/sound";

const channelStore = useChannelStore();
const soundStore = useSoundStore();
const open = ref(false);
const chatRef = ref<{ $el: HTMLElement } | null>(null);
// Messages that existed before this component appeared count as read
const seenCount = ref(channelStore.messages.length);

const unreadCount = computed(() => {
  if (open.value) return 0;
  return channelStore.messages.slice(seenCount.value).filter(msg => !msg.isSystem).length;
});
const unreadLabel = computed(() => (unreadCount.value > 9 ? "9+" : String(unreadCount.value)));

watch(() => channelStore.messages.length, (length, previous) => {
  if (open.value) {
    seenCount.value = length;
    return;
  }
  // The chat itself is unmounted while closed, so give the pop sound here
  if (length > previous && !channelStore.messages[length - 1]?.isSystem) soundStore.playSound("pop");
});

const close = () => {
  open.value = false;
};
const toggle = async () => {
  open.value = !open.value;
  if (!open.value) return;
  seenCount.value = channelStore.messages.length;
  await nextTick();
  chatRef.value?.$el?.querySelector<HTMLInputElement>(".chat-input")?.focus();
};
</script>

<style scoped>
/* Slim bar at the bottom of a card. The card sets --pad-x (its horizontal padding) so the
   button lines up with the card's content edge.
   No position here on purpose: the panel anchors to the nearest positioned ancestor (the sticky
   bottom block), so it opens above everything in that block, e.g. above the start button. */
.chat-bar {
  display: flex;
  justify-content: flex-end;
  box-sizing: border-box;
  padding: 6px var(--pad-x, 32px);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.chat-toggle {
  position: relative;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 2px solid rgba(255, 255, 255, 0.18);
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.25);
  color: #fff;
  font-size: 18px;
  cursor: pointer;
  transition: border-color 0.2s, background-color 0.2s;
}
.chat-toggle:hover, .is-open .chat-toggle { border-color: rgba(255, 255, 255, 0.35); background: rgba(255, 255, 255, 0.08); }
.chat-toggle:focus-visible, .icon-btn:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }

.unread-badge {
  position: absolute;
  top: -9px;
  right: -9px;
  box-sizing: border-box;
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  border: 2px solid rgba(22, 11, 33, 1);
  border-radius: 10px;
  background: var(--primary);
  color: #fff;
  font-size: 10px;
  font-weight: 800;
  line-height: 16px;
  text-align: center;
}

.chat-panel {
  position: absolute;
  right: var(--pad-x, 32px);
  bottom: calc(100% + 12px);
  width: 270px;
  max-width: calc(100vw - 32px);
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  background: rgba(22, 11, 33, 0.96);
  backdrop-filter: blur(12px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
  text-align: left;
}
.chat-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 8px 8px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}
.chat-panel-head h2 {
  margin: 0;
  color: rgba(255, 255, 255, 0.55);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-shadow: none;
}
.icon-btn {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 2px solid rgba(255, 255, 255, 0.18);
  border-radius: 6px;
  background: transparent;
  color: rgba(255, 255, 255, 0.85);
  font-size: 14px;
  cursor: pointer;
}
.icon-btn:hover { border-color: rgba(255, 255, 255, 0.35); background: rgba(255, 255, 255, 0.08); }

/* The chat brings its own box: flatten it inside the panel */
.chat-panel :deep(.chat-box) {
  height: min(320px, 50vh);
  border: 0;
  border-radius: 0;
  background: transparent;
}
</style>