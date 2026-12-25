<template>
  <div>
    <LoadingOverlay :show="channelStore.isLoading" />

    <div ref="wrapperRef" class="play-wrapper">
      <main class="page">
        <div class="setup-card card" :class="{ 'card-wide': $slots.aside }">
          <div class="back-corner">
            <BackLink />
          </div>
          <MinimalSettings :hide-keyboard="true" />
          <p class="eyebrow">{{ eyebrow }}</p>
          <h1 class="headline">{{ title }}</h1>

          <div class="card-grid">
            <section class="panel">
              <slot />
            </section>

            <section v-if="$slots.aside">
              <slot name="aside" />
            </section>
          </div>
        </div>
      </main>
    </div>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from "vue"
import { useChannelStore } from "@/stores/channel"
import LoadingOverlay from "@/components/page-layout/LoadingOverlay.vue"
import MinimalSettings from "@/components/page-ui/MinimalSettings.vue"
import BackLink from "@/components/page-ui/BackLink.vue"

const props = defineProps({
  eyebrow: { type: String, required: true },
  title: { type: String, required: true },
  // Skaliert die Seite auf großen Bildschirmen hoch (Party-Seiten)
  scale: { type: Boolean, default: false },
})

const channelStore = useChannelStore()
const wrapperRef = ref(null)

const resizeGame = () => {
  if (!wrapperRef.value) return

  const baseWidth = 1032
  const baseHeight = 832
  if (window.innerWidth < baseWidth || window.innerHeight < baseHeight) {
    wrapperRef.value.style.transform = "none"
    return
  }

  const scaleX = window.innerWidth / baseWidth
  const scaleY = window.innerHeight / baseHeight
  wrapperRef.value.style.transform = `scale(${Math.min(scaleX, scaleY)})`
}

onMounted(() => {
  if (!props.scale) return
  window.addEventListener("resize", resizeGame)
  resizeGame()
})

onUnmounted(() => {
  window.removeEventListener("resize", resizeGame)
})
</script>

<style scoped>
.play-wrapper {
  /* Mobil: Platz für die Zeile mit Back-Link und Icons, die am Fensterrand fixiert sind */
  padding-top: 44px;
  transform-origin: center center;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

/* Oben links, gespiegelt zu MinimalSettings (fixed, top/right 8px, Icon-Buttons 24px hoch):
   gleiche Linie, gleicher Abstand zur Ecke. Liegt wie MinimalSettings in der Karte, damit
   beide denselben Bezugsrahmen haben: mobil das Fenster, ab 576 px die Karte
   (backdrop-filter macht sie zum Bezugsrahmen für fixed). */
.back-corner {
  position: fixed;
  top: 0;
  left: 8px;
  z-index: 100;
}

.back-corner :deep(.back-link) {
  min-height: 40px;
}

.page {
  width: 100%;
  display: flex;
  justify-content: center;
  padding: 16px 0;
}

/* Mobil (Basis): keine Karte, nur der Inhalt */
.card {
  width: 100%;
  max-width: 500px;
  position: relative;
  overflow: hidden;
  border-radius: 8px;
  padding: 8px 0 24px;
  box-sizing: border-box;
}

/* =========================================================
   HEADLINE (Stil der SEO-Landingpages)
   ========================================================= */

.eyebrow {
  margin: 0 0 6px;
  color: var(--primary);
  font-size: 11px;
  font-weight: 800;
  line-height: 1.5;
  letter-spacing: 0.12em;
  text-align: left;
}

.setup-card .headline {
  margin: 0 0 28px;
  color: #fff;
  font-family: var(--font-display), sans-serif;
  font-size: clamp(30px, 4vw, 46px);
  font-weight: 900;
  line-height: 1.12;
  letter-spacing: -0.035em;
  text-align: left;
  text-transform: none;
  text-shadow: none;
}

.card-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 32px;
}

.panel {
  min-width: 0;
}

/* Ab 576 px: Karte mit Hintergrund, Rand und Schatten */
@media (min-width: 576px) {
  .play-wrapper {
    padding-top: 16px;
  }

  .card {
    background: radial-gradient(
      circle at 50% 50%,
      rgba(168, 85, 247, 0.12),
      transparent 50%
    ),
    linear-gradient(
      135deg,
      rgba(32, 16, 46, 0.95),
      rgba(18, 9, 28, 0.98)
    );
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.08);
    box-shadow:
      inset 0 1px 1px rgba(255, 255, 255, 0.15),
      0 8px 32px rgba(0, 0, 0, 0.4);
    /* oben mehr Platz für die Zeile mit Back-Link und Icons */
    padding: 56px 32px 32px;
  }
}

/* Mit zweiter Spalte (Create-Seiten) auf großen Bildschirmen zweispaltig */
@media (min-width: 1024px) {
  .card.card-wide {
    max-width: 1000px;
  }

  .card-wide .card-grid {
    grid-template-columns: 1fr 1fr;
    gap: 64px;
    align-items: start;
  }
}
</style>