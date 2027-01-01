<script setup lang="ts">
import { computed, ref } from 'vue'
import { Icon } from '@iconify/vue'
import world from '@/data/worldPixels.json'
import {
  formatStars,
  getCountryName,
  getFlagUrl,
  type CountryMetric
} from '@/composables/useCountryStars'

const props = defineProps<{
  ranking: { country: string; sum: number; avg: number }[]
  metric: CountryMetric
}>()

const paths = Object.entries(world.countries as Record<string, string>)

const hovered = ref<string | null>(null)
const pinned = ref<string | null>(null)

const MIN_ZOOM = 1
const MAX_ZOOM = 3

const svgRef = ref<SVGSVGElement | null>(null)
const zoom = ref(1)
const pan = ref({ x: 0, y: 0 })

const isDragging = ref(false)
const dragStart = { x: 0, y: 0, panX: 0, panY: 0 }
let dragMoved = false

const viewBox = computed(() => {
  const w = world.width / zoom.value
  const h = world.height / zoom.value
  return `${pan.value.x} ${pan.value.y} ${w} ${h}`
})

const clampPan = (x: number, y: number, z: number) => {
  const w = world.width / z
  const h = world.height / z
  return {
    x: Math.min(Math.max(0, x), world.width - w),
    y: Math.min(Math.max(0, y), world.height - h)
  }
}

const resetZoom = () => {
  zoom.value = 1
  pan.value = { x: 0, y: 0 }
}

const onWheel = (event: WheelEvent) => {
  const svg = svgRef.value
  if (!svg) return

  const rect = svg.getBoundingClientRect()
  const relX = (event.clientX - rect.left) / rect.width
  const relY = (event.clientY - rect.top) / rect.height

  const currentW = world.width / zoom.value
  const currentH = world.height / zoom.value
  const cursorX = pan.value.x + relX * currentW
  const cursorY = pan.value.y + relY * currentH

  const delta =
    event.deltaMode === 1
      ? event.deltaY * 32
      : event.deltaMode === 2
        ? event.deltaY * rect.height
        : event.deltaY

  const clampedDelta = Math.max(-180, Math.min(180, delta))
  const factor = Math.exp(-clampedDelta * 0.003)
  const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom.value * factor))

  if (nextZoom <= 1.02) {
    resetZoom()
    return
  }

  const nextW = world.width / nextZoom
  const nextH = world.height / nextZoom

  zoom.value = nextZoom
  pan.value = clampPan(cursorX - relX * nextW, cursorY - relY * nextH, nextZoom)
}

const onPointerDown = (event: PointerEvent) => {
  if (event.button !== 0 || zoom.value <= 1) return
  isDragging.value = true
  dragMoved = false
  dragStart.x = event.clientX
  dragStart.y = event.clientY
  dragStart.panX = pan.value.x
  dragStart.panY = pan.value.y
}

const onPointerMove = (event: PointerEvent) => {
  if (!isDragging.value || !svgRef.value) return

  const dx = event.clientX - dragStart.x
  const dy = event.clientY - dragStart.y
  if (Math.hypot(dx, dy) > 4) {
    dragMoved = true
    hovered.value = null
  }

  const rect = svgRef.value.getBoundingClientRect()
  const scaleX = world.width / zoom.value / rect.width
  const scaleY = world.height / zoom.value / rect.height

  pan.value = clampPan(
    dragStart.panX - dx * scaleX,
    dragStart.panY - dy * scaleY,
    zoom.value
  )
}

const onPointerUp = () => {
  isDragging.value = false
}

const onSvgClick = () => {
  if (dragMoved) {
    dragMoved = false
    return
  }
  pinned.value = null
}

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

const globals = computed(() => {
  const sum = props.ranking.reduce((acc, entry) => acc + entry.sum, 0)
  const avg =
    props.ranking.length > 0
      ? props.ranking.reduce((acc, entry) => acc + entry.avg, 0) /
        props.ranking.length
      : 0
  return { sum, avg }
})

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
  if (dragMoved) return
  pinned.value = pinned.value === code ? null : code
}
</script>

<template>
  <div class="world-map">
    <div class="viewport" :style="{ '--zoom': zoom }">
      <svg
        ref="svgRef"
        class="map"
        :class="{ panning: isDragging }"
        :viewBox="viewBox"
        role="img"
        aria-label="World map of collected stars per country"
        @wheel.prevent="onWheel"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
        @click="onSvgClick"
        @pointerleave="hovered = null; onPointerUp()"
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
          @pointerenter="!isDragging && (hovered = code)"
          @pointerleave="hovered = null"
          @click.stop="togglePin(code)"
        />
      </svg>

      <button
        v-if="zoom > 1"
        type="button"
        class="reset-btn"
        @click.stop="resetZoom"
      >
        Reset ({{ Math.round(zoom * 100) }}%)
      </button>
    </div>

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
            <Icon icon="pixel:star-solid" class="star" aria-hidden="true" />
            {{ formatStars(active.entry.sum) }}
          </span>
          <span class="stat">
            <span class="stat-label">Average</span>
            <Icon icon="pixel:star-solid" class="star" aria-hidden="true" />
            {{ formatStars(active.entry.avg) }}
          </span>
        </template>
        <span v-else class="empty">No stars yet</span>
      </template>
      <template v-else>
        <img
          class="flag"
          :src="getFlagUrl('un')"
          alt=""
          width="28"
          height="20"
        />
        <span class="name">Global</span>
        <span class="badge">{{ props.ranking.length }} countries</span>
        <span class="stat">
          <span class="stat-label">Total</span>
          <Icon icon="pixel:star-solid" class="star" aria-hidden="true" />
          {{ formatStars(globals.sum) }}
        </span>
        <span class="stat">
          <span class="stat-label">Average</span>
          <Icon icon="pixel:star-solid" class="star" aria-hidden="true" />
          {{ formatStars(globals.avg) }}
        </span>
      </template>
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

.viewport {
  position: relative;
  overflow: hidden;
}

.map {
  display: block;
  width: 100%;
  height: auto;
  user-select: none;
}

.map.panning {
  cursor: grabbing;
}

.land,
.country {
  fill: rgba(255, 255, 255, 0.13);
}

.country {
  stroke: transparent;
  stroke-width: calc(0.36 / var(--zoom, 1));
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

.reset-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 4px 10px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 6px;
  background: rgba(20, 20, 24, 0.85);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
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
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.badge + .stat {
  margin-left: auto;
}

.star {
  color: #ffd54a;
  font-size: 1em;
}

.stat-label {
  margin-right: 2px;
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