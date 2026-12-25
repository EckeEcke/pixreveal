<template>
  <div>
    <LoadingOverlay :show="channelStore.isLoading" />

    <div ref="wrapperRef" class="play-wrapper">
      <div class="back-btn-wrapper">
        <button class="back-btn" @click="$router.push('/')" data-sfx="back">
          <Icon icon="pixel:angle-left-solid" />
        </button>
      </div>

      <main class="page">
        <div class="setup-card card" :class="{ 'card-wide': $slots.aside }">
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
import { Icon } from "@iconify/vue"
import { useChannelStore } from "@/stores/channel"
import LoadingOverlay from "@/components/page-layout/LoadingOverlay.vue"
import MinimalSettings from "@/components/page-ui/MinimalSettings.vue"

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
  transform-origin: center center;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

.back-btn-wrapper {
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
}

.page {
  width: 100%;
  display: flex;
  justify-content: center;
  padding: 16px 0;
}

.card {
  width: 100%;
  max-width: 500px;
  position: relative;
  overflow: hidden;
  border-radius: 8px;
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
  padding: 32px;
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