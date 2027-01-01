<script setup lang="ts">
import { computed, ref } from 'vue'
import world from '@/data/worldPixels.json'
import {
  formatStars,
  getCountryName,
  getFlagUrl,
  type CountryMetric
} from '@/composables/useCountryStars'

const props = defineProps<{
  /** Bereits nach der aktiven Metrik sortiert */
  ranking: { country: string; sum: number; avg: number }[]
  metric: CountryMetric
}>()

const paths = Object.entries(world.countries as Record<string, string>)

const hovered = ref<string | null>(null)
const pinned = ref<string | null>(null)

const byCode = computed(
  () =>
    new Map(
      props.ranking.map((entry, index) => [
        entry.country.toUpperCase(),
        { entry, position: index + 1 }
      ])
    )
)

const maxValue = computed(() =>
  Math.max(1, ...props.ranking.map((entry) => entry[props.metric]))
)

// Wurzel-Skala, damit kleine Länder neben dem Spitzenreiter sichtbar bleiben
const getStrength = (code: string) => {
  const value = byCode.value.get(code)?.entry[props.metric]
  return value ? 0.3 + 0.7 * Math.sqrt(value / maxValue.value) : null
}

const activeCode = computed(() => hovered.value ?? pinned.value)

const active = computed(() => {
  const code = activeCode.value
  if (!code) return null
  return { code, ...byCode.value.get(code) }
})

const togglePin = (code: string) => {
  pinned.value = pinned.value === code ? null : code
}
</script>

<template>
  <div class="world-map">
    <svg
      class="map"
      :viewBox="`0 0 ${world.width} ${world.height}`"
      role="img"
      aria-label="World map of collected stars per country"
      @click="pinned = null"
      @pointerleave="hovered = null"
    >
      <path class="land" :d="world.other" @pointerenter="hovered = null" />
      <path
        v-for="[code, d] in paths"
        :key="code"
        :d="d"
        class="country"
        :class="{
          ranked: getStrength(code) !== null,
          active: activeCode === code
        }"
        :style="{ '--strength': getStrength(code) ?? 1 }"
        @pointerenter="hovered = code"
        @pointerleave="hovered = null"
        @click.stop="togglePin(code)"
      />
    </svg>

    <div class="info" aria-live="polite">
      <template v-if="active">
        <img
          class="flag"
          :src="getFlagUrl(active.code)"
          alt=""
          width="28"
          height="20"
        />
        <span class="name">{{ getCountryName(active.code) }}</span>
        <template v-if="active.entry">
          <span class="badge">#{{ active.position }}</span>
          <span class="stat">
            <span class="stat-label">Total</span>
            <span class="star" aria-hidden="true">★</span>
            {{ formatStars(active.entry.sum) }}
          </span>
          <span class="stat">
            <span class="stat-label">Average</span>
            <span class="star" aria-hidden="true">★</span>
            {{ formatStars(active.entry.avg) }}
          </span>
        </template>
        <span v-else class="empty">No stars yet</span>
      </template>
      <span v-else class="empty">Hover or click a country</span>
    </div>
  </div>
</template>

<style scoped>
.world-map {
  margin-bottom: 24px;
  padding: 16px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
}

.map {
  display: block;
  width: 100%;
  height: auto;
}

.land,
.country {
  fill: rgba(255, 255, 255, 0.13);
}

/* Unsichtbarer Rand schließt die Lücken zwischen den Pixeln beim Hovern */
.country {
  stroke: transparent;
  stroke-width: 0.36;
  pointer-events: all;
  cursor: pointer;
}

.country.ranked {
  fill: var(--primary);
  fill-opacity: var(--strength);
}

.country.active {
  fill: #ffd54a;
  fill-opacity: 1;
}

.info {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 40px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  text-align: left;
}

.flag {
  width: 28px;
  height: 20px;
  object-fit: cover;
  border-radius: 3px;
}

.name {
  overflow: hidden;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.badge {
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.08);
  font-weight: 700;
}

.stat {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.badge + .stat {
  margin-left: auto;
}

.star {
  color: #ffd54a;
}

.stat-label {
  margin-right: 6px;
  color: rgba(255, 255, 255, 0.5);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.empty {
  color: rgba(255, 255, 255, 0.55);
  font-size: 14px;
}
</style>