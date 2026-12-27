
<template>
  <div class="header-settings">
    <button @click="toggleSound" title="Toggle Sound">
      <Icon
        class="status-icon"
        :icon="
          soundStore.isAudioEnabled
            ? 'pixel:sound-on-solid'
            : 'pixel:sound-mute-solid'
        "
      />
    </button>

    <button @click="toggleFullscreen" title="Toggle Fullscreen">
      <Icon
        class="status-icon"
        :icon="isFullscreen ? 'pixel:expand-solid' : 'pixel:expand'"
      />
    </button>
  </div>
</template>

<script setup>
import { useSoundStore } from "@/stores/sound";
import { Icon } from "@iconify/vue";
import { ref, onMounted, onUnmounted } from "vue";

const soundStore = useSoundStore();
const isBrowser = typeof document !== "undefined";

const isFullscreen = ref(
  isBrowser ? !!document.fullscreenElement : false,
);

const handleFullscreenChange = () => {
  if (!isBrowser) return;
  isFullscreen.value = !!document.fullscreenElement;
};

onMounted(() => {
  if (!isBrowser) return;

  document.addEventListener("fullscreenchange", handleFullscreenChange);
});

onUnmounted(() => {
  if (!isBrowser) return;

  document.removeEventListener("fullscreenchange", handleFullscreenChange);
});

const toggleSound = () => {
  soundStore.isAudioEnabled = !soundStore.isAudioEnabled;
  soundStore.playSound("click");
};

const toggleFullscreen = () => {
  if (!isBrowser) return;

  const elem = document.documentElement;

  soundStore.playSound("click");

  if (!document.fullscreenElement) {
    if (elem.requestFullscreen) {
      void elem.requestFullscreen();
    } else if (elem.webkitRequestFullscreen) {
      void elem.webkitRequestFullscreen();
    }
  } else {
    if (document.exitFullscreen) {
      void document.exitFullscreen();
    }
  }
};
</script>

<style scoped>
.header-settings {
  display: flex;
  align-items: center;
  gap: 8px;

  @media (max-width: 375px) {
    gap: 0;
  }
}

button {
  background: none;
  border: none;
  color: white;
  cursor: pointer;
  padding: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0.85;
  transition:
    opacity 0.2s ease,
    transform 0.1s ease;
}

button:hover {
  opacity: 1;
}

.status-icon {
  font-size: 20px;
}

button:active {
  transform: scale(0.9);
}
</style>
