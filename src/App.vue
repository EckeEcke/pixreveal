<template>
  <Analytics
    :script-src="isProd ? '/_va/script.js' : undefined"
    :endpoint="isProd ? '/_va' : undefined"
    :mode="isProd ? 'production' : 'development'"
  />
  <SpeedInsights />
  <div>
    <div class="pixelCon">
      <div
        v-for="(style, i) in pixels"
        :key="i"
        class="pixel"
        :style="style"
      ></div>
    </div>
    <div class="app-container">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" :key="route.fullPath" />
        </transition>
      </router-view>
      <audio ref="audio" loop></audio>
    </div>
  </div>
</template>

<script setup>
import { watch, ref, onMounted, onBeforeUnmount } from "vue"
import { useSoundStore } from "./stores/sound"
import { usePlayerStore } from "./stores/player"
import { useGameStore } from "./stores/game"
import { Analytics } from "@vercel/analytics/vue"
import { useRoute } from "vue-router"
import { useConfigStore } from "./stores/config"
import { useDailyStore } from "./stores/daily"
import { createGameDataBootstrap } from "./utils/gameDataBootstrap"
import { SpeedInsights } from '@vercel/speed-insights/vue';

const route = useRoute()

const isProd = import.meta.env.PROD

const playerStore = usePlayerStore()
const configStore = useConfigStore()
const soundStore = useSoundStore()
const dailyStore = useDailyStore()
const gameStore = useGameStore()

const gameData = createGameDataBootstrap({
  daily: () => dailyStore.fetchDailyData(),
  scores: () => gameStore.fetchScores(),
  userArt: () => configStore.fetchUgcDrawings(),
  defer: (load) => {
    if ("requestIdleCallback" in window) {
      const handle = window.requestIdleCallback(load, { timeout: 3000 })
      return () => window.cancelIdleCallback(handle)
    }
    const handle = window.setTimeout(load, 1000)
    return () => window.clearTimeout(handle)
  },
})

const createRandom = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const random = createRandom(7)

const pixels = Array.from({ length: 80 }, () => {
  const duration = 10 + random() * 10
  return {
    animationDuration: `${duration.toFixed(2)}s`,
    animationDelay: `-${(random() * duration).toFixed(2)}s`,
    "--peak": (0.06 + random() * 0.12).toFixed(2),
  }
})

const audio = ref(null)

const MUSIC_ROUTES = new Set([
  "classic",
  "inspect",
  "gravity",
  "party-host",
  "online",
  "cell-split",
  "daily",
])

const tracklist = [
  "/assets/audio/music10.mp3",
  "/assets/audio/music11.mp3",
  "/assets/audio/music12.mp3",
  "/assets/audio/music13.mp3",
  "/assets/audio/music14.mp3",
]

const randomIndex = Math.floor(Math.random() * tracklist.length)

const ensureMusicSrc = () => {
  if (!audio.value) return
  if (audio.value.src) return
  audio.value.src = tracklist[randomIndex]
  audio.value.load?.()
}

const shouldPlayMusic = () => {
  const routeName = String(route.name ?? "")
  return (
    !!audio.value &&
    !playerStore.isCreatorMode &&
    soundStore.isAudioEnabled &&
    MUSIC_ROUTES.has(routeName)
  )
}

const syncMusicPlayback = async () => {
  if (!audio.value) return

  if (!shouldPlayMusic()) {
    audio.value.pause()
    audio.value.currentTime = 0
    return
  }

  ensureMusicSrc()
  try {
    await audio.value.play()
  } catch {}
}

watch(
  [
    () => route.name,
    () => soundStore.isAudioEnabled,
    () => playerStore.isCreatorMode,
  ],
  () => syncMusicPlayback(),
  { immediate: true },
)

let wakeLock = null

const requestWakeLock = async () => {
  if (!("wakeLock" in navigator)) return
  if (wakeLock) return

  try {
    wakeLock = await navigator.wakeLock.request("screen")
    wakeLock.addEventListener("release", () => {
      if (document.visibilityState === "visible") {
        wakeLock = null
        setTimeout(() => {
          requestWakeLock()
        }, 250)
      }
    })
  } catch (err) {
    console.warn(`WakeLock failed: ${err.name}`)
  }
}

const releaseWakeLock = async () => {
  if (!wakeLock) return
  try {
    await wakeLock.release()
  } finally {
    wakeLock = null
  }
}

const handleVisibilityChange = () => {
  if (document.visibilityState === "visible") {
    requestWakeLock()
  } else {
    releaseWakeLock()
  }
}

onMounted(() => {
  if (route.name) gameData.enterRoute(route.meta.seoLanding === true || route.meta.staticContent === true)

  requestWakeLock()
  document.addEventListener("visibilitychange", handleVisibilityChange)
  const urlParams = new URLSearchParams(window.location.search)
  if (urlParams.get("creator") === "true") {
    playerStore.isCreatorMode = true
  }

  syncMusicPlayback()

  const startAudioOnFirstInteraction = async () => {
    if (!shouldPlayMusic()) return

    await syncMusicPlayback()

    if (!audio.value?.paused) {
      document.removeEventListener("click", startAudioOnFirstInteraction)
      document.removeEventListener("pointerdown", startAudioOnFirstInteraction)
      document.removeEventListener("keydown", onKeydownUnlock)
    }
  }

  const onKeydownUnlock = (e) => {
    if (e.key === "Enter" || e.keyCode === 13) startAudioOnFirstInteraction()
  }

  document.addEventListener("click", startAudioOnFirstInteraction)
  document.addEventListener("pointerdown", startAudioOnFirstInteraction)
  document.addEventListener("keydown", onKeydownUnlock)
})

watch(
  () => route.name,
  (name) => {
    if (name) gameData.enterRoute(route.meta.seoLanding === true || route.meta.staticContent === true)
    if (document.visibilityState === "visible") requestWakeLock()
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  gameData.dispose()
  document.removeEventListener("visibilitychange", handleVisibilityChange)
  releaseWakeLock()
})
</script>

<style>
@keyframes new-blink {
  0%,
  50%,
  100% {
    opacity: 0;
  }
  25% {
    opacity: var(--peak, 0.3);
  }
}

.app-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 32px);
  padding: 16px;
  position: relative;
  z-index: 1;
}

.pixelCon {
  position: fixed;
  inset: -10%;
  width: 120%;
  height: 120%;
  overflow: hidden;
  opacity: 0.9;
  background: radial-gradient(circle, #4a1d63 0%, #0a0510 100%);
  display: grid;
  grid-template-columns: repeat(10, minmax(0, 1fr));
  align-content: start;
  gap: 1px;
  pointer-events: none;
}

.pixel {
  background: var(--purple-glow);
  aspect-ratio: 1;
  opacity: 0;
  animation: new-blink 14s infinite;
  border-radius: 6px;
}

@media (max-width: 768px) {
  .pixelCon {
    grid-template-columns: repeat(8, minmax(0, 1fr));
  }
}

/* Auf kleinen Screens bleibt der Verlauf, nur die Kacheln entfallen */
@media (max-width: 576px) {
  .pixel {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pixel {
    animation: none;
  }
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease-out;
}
</style>