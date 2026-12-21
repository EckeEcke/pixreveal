<template>
  <div class="gallery-container">
    <button class="back-btn" aria-label="Go back" @click="$router.back()" data-sfx="back">
      <Icon icon="pixel:angle-left-solid" />
    </button>
    <header class="gallery-header">
      <div class="gallery-header-copy">
        <p class="eyebrow">MADE BY THE COMMUNITY</p>
        <h1 class="headline">User <span>Gallery</span></h1>
        <p class="intro">
          <template v-if="userDrawings.length">
            <strong>{{ userDrawings.length }}</strong> drawings made by PixReveal players.
          </template>
          <template v-else>Pixel art made by PixReveal players.</template>
        </p>
        <p class="gallery-hint">Turn on “Include user art” in the game setup to play with these drawings.</p>
      </div>
      <ButtonLinkPrimary class="gallery-cta-btn" link="/editor">Create pixel art</ButtonLinkPrimary>
    </header>

    <div v-if="isLoading" class="hint" role="status">
      <LoadingAnimation text="Loading user art..." />
    </div>
    <p v-else-if="loadFailed" class="hint" role="alert">
      Could not load user art. <button class="retry-link" @click="loadDrawings">Try again</button>
    </p>
    <p v-else-if="!userDrawings.length" class="hint">No user drawings found.</p>

    <div class="filter-wrapper" v-if="userDrawings.length">
      <section class="filter-bar" aria-label="Filter and sort">
        <button
          type="button"
          class="panel-trigger"
          aria-haspopup="dialog"
          :aria-expanded="filterOpen"
          data-sfx="click"
          @click="filterOpen = true"
        >
          <span class="panel-icon" aria-hidden="true"><Icon icon="pixel:filter" /></span>
          <span class="panel-label">FILTER &amp; SORT</span>
          <span class="panel-meta">
            <span class="meta-item">
              <span class="meta-key">Category</span>
              <strong>{{ activeCategory === "all" ? "All" : activeCategory }}</strong>
            </span>
            <span class="meta-sep" aria-hidden="true">·</span>
            <span class="meta-item">
              <span class="meta-key">Sort</span>
              <strong>{{ sortMode === "newest" ? "Newest" : "A–Z" }}</strong>
            </span>
            <span class="meta-sep" aria-hidden="true">·</span>
            <span class="meta-item">
              <strong>{{ visibleEntries.length === userDrawings.length ? `${userDrawings.length} drawings` : `${visibleEntries.length} / ${userDrawings.length}` }}</strong>
            </span>
          </span>
        </button>
      </section>
    </div>

    <ModalWrapper v-if="filterOpen" @close="filterOpen = false">
      <button
        type="button"
        aria-label="Close filter and sort"
        data-sfx="back"
        class="close-btn"
        @click="filterOpen = false"
      >
        <Icon icon="pixel:window-close-solid" />
      </button>

      <h2>FILTER &amp; SORT</h2>

      <div class="filter-modal-body">
        <section class="setting-group category-setting">
          <div class="setting-heading">
            <span class="selection-label">CATEGORY</span>
          </div>
          <SettingsSelect
            :model-value="activeCategory"
            :options="categoryOptions"
            aria-label="Category"
            @update:model-value="activeCategory = $event"
          />
        </section>

        <section class="setting-group sort-setting">
          <div class="setting-heading">
            <span class="selection-label">SORT BY</span>
          </div>
          <div class="segment segment-2">
            <label
              v-for="option in sortOptions"
              :key="option.value"
              class="segment-item"
              :class="{ 'is-selected': sortMode === option.value }"
            >
              <input
                type="radio"
                name="gallerySort"
                :value="option.value"
                :checked="sortMode === option.value"
                @change="sortMode = option.value"
              />
              <span class="segment-label">{{ option.label }}</span>
            </label>
          </div>
        </section>
      </div>

      <div class="filter-modal-actions">
        <ButtonPrimary
          data-sfx="click"
          class="btn-primary"
          @clicked="filterOpen = false"
        >
          DONE
        </ButtonPrimary>
      </div>
    </ModalWrapper>

    <div v-if="userDrawings.length" class="gallery-grid">
      <figure v-for="entry in visibleEntries" :key="entry.index" class="tile">
        <button
          class="art-button"
          :disabled="!imageUrls[entry.index]"
          :aria-label="'View ' + entry.drawing.name"
          @click="openDrawing(entry.index)"
        >
          <img v-if="imageUrls[entry.index]" class="preview" :src="imageUrls[entry.index]" :alt="entry.drawing.name" width="256" height="256" loading="lazy" />
          <div v-else class="preview placeholder">
            <LoadingAnimation v-if="isGenerating" size="small" aria-label="Loading preview" />
            <span v-else>Preview unavailable</span>
          </div>
        </button>
        <figcaption class="tile-caption">
          <span class="tile-title" :title="entry.drawing.name">{{ entry.drawing.name }}</span>
          <span v-if="entry.drawing.category" class="tile-category">{{ entry.drawing.category }}</span>
        </figcaption>
      </figure>
    </div>

    <section v-if="userDrawings.length" class="gallery-cta" aria-labelledby="cta-title">
      <div>
        <h2 id="cta-title">Your drawing isn't here yet?</h2>
        <p>Create your own pixel art and submit it. Approved drawings show up in this gallery.</p>
      </div>
      <ButtonLinkPrimary link="/editor">Create pixel art</ButtonLinkPrimary>
    </section>

    <dialog
      ref="artDialog"
      class="art-dialog"
      aria-labelledby="art-title"
      @click="closeOnBackdrop"
      @close="selectedIndex = null"
      @keydown.left.prevent="navigateDrawing(-1)"
      @keydown.right.prevent="navigateDrawing(1)"
      @keydown.esc.stop.prevent="artDialog.close()"
      @touchstart.passive="onTouchStart"
      @touchend.passive="onTouchEnd"
      @touchcancel.passive="touchStart = null"
    >
      <template v-if="selectedDrawing">
        <header class="dialog-header">
          <div class="dialog-meta">
            <h2 id="art-title">{{ selectedDrawing.name }}</h2>
            <p v-if="selectedDrawing.category" class="dialog-category">{{ selectedDrawing.category }}</p>
          </div>
          <button class="close-btn" type="button" aria-label="Close drawing" data-sfx="back" @click="artDialog.close()">
            <Icon icon="pixel:window-close-solid" />
          </button>
        </header>
        <div class="dialog-stage">
          <img
            v-if="selectedImageUrl"
            class="preview enlarged-preview"
            :src="selectedImageUrl"
            :alt="selectedDrawing.name"
            width="256"
            height="256"
          />
          <div v-else class="preview enlarged-preview placeholder">
            <span>Preview unavailable</span>
          </div>
        </div>
        <nav class="drawing-navigation" aria-label="Browse drawings">
          <ButtonSecondary :disabled="previousIndex === -1" data-sfx="click" @clicked="navigateDrawing(-1)">
            <Icon icon="pixel:angle-left-solid" />
          </ButtonSecondary>
          <span class="drawing-counter">{{ selectedPosition + 1 }} / {{ visibleIndices.length }}</span>
          <ButtonSecondary :disabled="nextIndex === -1" data-sfx="click" @clicked="navigateDrawing(1)">
            <Icon icon="pixel:angle-right-solid" />
          </ButtonSecondary>
        </nav>
      </template>
    </dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { Icon } from "@iconify/vue"
import { useConfigStore } from "@/stores/config"
import { useDrawingImageUrls } from "@/composables/useDrawingImageUrls"
import ModalWrapper from "@/components/modals/ModalWrapper.vue"
import ButtonLinkPrimary from "@/components/page-ui/ButtonLinkPrimary.vue"
import ButtonPrimary from "@/components/page-ui/ButtonPrimary.vue"
import ButtonSecondary from "@/components/page-ui/ButtonSecondary.vue"
import LoadingAnimation from "@/components/page-layout/LoadingAnimation.vue"
import SettingsSelect from "@/components/page-ui/SettingsSelect.vue"

const configStore = useConfigStore()
const isLoading = ref(false)
const loadFailed = ref(false)
const artDialog = ref(null)
const selectedIndex = ref(null)
const activeCategory = ref("all")
const sortMode = ref("newest")
const filterOpen = ref(false)
const userDrawings = computed(() =>
  Array.isArray(configStore.ugcDrawings) ? [...configStore.ugcDrawings].reverse() : [],
)
const { imageUrls, isGenerating } = useDrawingImageUrls(userDrawings)
const selectedDrawing = computed(() => selectedIndex.value === null ? null : userDrawings.value[selectedIndex.value])
const selectedImageUrl = computed(() => selectedIndex.value === null ? null : imageUrls.value[selectedIndex.value])

const categories = computed(() => {
  const counts = new Map()
  for (const drawing of userDrawings.value) {
    if (!drawing.category) continue
    counts.set(drawing.category, (counts.get(drawing.category) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
})

const categoryOptions = computed(() => [
  { value: "all", label: `ALL (${userDrawings.value.length})` },
  ...categories.value.map((category) => ({
    value: category.name,
    label: `${category.name.toUpperCase()} (${category.count})`,
  })),
])
const sortOptions = [
  { value: "newest", label: "NEWEST" },
  { value: "name", label: "A–Z" },
]

const visibleEntries = computed(() => {
  const entries = userDrawings.value
    .map((drawing, index) => ({ drawing, index }))
    .filter(({ drawing }) => activeCategory.value === "all" || drawing.category === activeCategory.value)
  if (sortMode.value === "name") {
    entries.sort((a, b) => String(a.drawing.name ?? "").localeCompare(String(b.drawing.name ?? "")))
  }
  return entries
})
const visibleIndices = computed(() => visibleEntries.value.map((entry) => entry.index))
const selectedPosition = computed(() =>
  selectedIndex.value === null ? -1 : visibleIndices.value.indexOf(selectedIndex.value),
)

const loadDrawings = async () => {
  isLoading.value = true
  loadFailed.value = false
  try {
    await configStore.fetchUgcDrawings()
    loadFailed.value = !configStore.ugcLoaded
  } catch {
    loadFailed.value = true
  } finally {
    isLoading.value = false
  }
}

const onKeydown = (event) => {
  if (event.key === "Escape" && filterOpen.value) {
    filterOpen.value = false
  }
}

onMounted(() => {
  void loadDrawings()
  window.addEventListener("keydown", onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown)
})

const findAdjacent = (direction) => {
  if (selectedPosition.value === -1) return -1
  for (let position = selectedPosition.value + direction; position >= 0 && position < visibleIndices.value.length; position += direction) {
    const index = visibleIndices.value[position]
    if (imageUrls.value[index]) return index
  }
  return -1
}
const previousIndex = computed(() => findAdjacent(-1))
const nextIndex = computed(() => findAdjacent(1))
const navigateDrawing = (direction) => {
  const index = findAdjacent(direction)
  if (index !== -1) selectedIndex.value = index
}
let touchStart = null
const onTouchStart = (event) => {
  if (event.touches.length !== 1) {
    touchStart = null
    return
  }
  const touch = event.touches[0]
  touchStart = { x: touch.clientX, y: touch.clientY }
}
const onTouchEnd = (event) => {
  if (!touchStart) return
  const touch = event.changedTouches[0]
  const dx = touch.clientX - touchStart.x
  const dy = touch.clientY - touchStart.y
  touchStart = null
  if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return
  navigateDrawing(dx < 0 ? 1 : -1)
}
const openDrawing = async (index) => {
  if (!imageUrls.value[index]) return
  selectedIndex.value = index
  await nextTick()
  artDialog.value?.showModal()
}
const closeOnBackdrop = (event) => {
  if (event.target !== artDialog.value) return
  const bounds = artDialog.value.getBoundingClientRect()
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
    artDialog.value.close()
  }
}
watch(userDrawings, () => {
  artDialog.value?.close()
  selectedIndex.value = null
  activeCategory.value = "all"
})
</script>

<style scoped>
.gallery-container {
  width: 100%;
  max-width: 1000px;
  margin-inline: auto;
  padding: 0 16px 64px;
  box-sizing: border-box;
}
.gallery-header {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
  margin: 12px 0 22px;
}
.gallery-header-copy {
  min-width: 0;
}
@media (min-width: 700px) {
  .gallery-header {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
    gap: 24px;
  }
  .gallery-cta-btn {
    flex: none;
  }
}
.eyebrow {
  margin: 0 0 6px;
  color: var(--primary);
  font-size: 11px;
  font-weight: 800;
  line-height: 1.5;
  letter-spacing: 0.12em;
  text-align: left;
}
.headline {
  margin: 0 0 10px;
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
.headline > span { color: var(--primary); }
.intro { margin: 0; line-height: 1.5; }
.gallery-hint { margin: 4px 0 0; color: rgba(255, 255, 255, 0.56); font-size: 12px; line-height: 1.45; }
.hint { margin-block: 24px; color: var(--color-secondary); }
.retry-link { color: var(--primary); font: inherit; text-decoration: underline; }

.filter-wrapper {
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  padding-top: 14px;
}
.filter-bar {
  margin-bottom: 20px;
}
.panel-trigger {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
  width: 100%;
  padding: 6px 4px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: rgba(255, 255, 255, 0.78);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: color 0.15s ease, background-color 0.15s ease;
}
.panel-trigger:hover,
.panel-trigger:focus-visible {
  outline: none;
  color: var(--white);
  background: rgba(255, 255, 255, 0.05);
}
.panel-icon {
  display: grid;
  place-items: center;
  flex: 0 0 32px;
  width: 32px;
  height: 32px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 8px;
  background: transparent;
  color: rgba(255, 255, 255, 0.72);
  font-size: 17px;
}
.panel-trigger:hover .panel-icon,
.panel-trigger:focus-visible .panel-icon {
  color: var(--white);
  border-color: rgba(255, 255, 255, 0.32);
}
.panel-label {
  color: var(--white);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
}
.panel-meta {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 8px;
  min-width: 0;
  font-size: 12px;
  line-height: 1.3;
}
.meta-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
}
.meta-key {
  color: rgba(255, 255, 255, 0.48);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.meta-item strong {
  color: var(--white);
  font-weight: 700;
}
.meta-sep {
  color: rgba(255, 255, 255, 0.28);
}

:deep(.modal-content) {
  overflow: visible;
}
.filter-modal-body {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.setting-group { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.setting-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; min-height: 20px; }
.selection-label {
  color: var(--primary);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  white-space: nowrap;
}
.segment {
  display: grid;
  border: 2px solid rgba(255, 255, 255, 0.18);
  background: rgba(0, 0, 0, 0.25);
}
.segment-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.segment-item { position: relative; min-width: 0; cursor: pointer; }
.segment-item + .segment-item { border-left: 2px solid rgba(255, 255, 255, 0.1); }
.segment-item input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.segment-label {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 36px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.05em;
  white-space: nowrap;
}
@media (hover: hover) {
  .segment-item:not(.is-selected):hover .segment-label {
    background: rgba(255, 255, 255, 0.06);
    color: #fff;
  }
}
.segment-item.is-selected .segment-label { background: var(--primary); color: #fff; }
.segment-item input:focus-visible + .segment-label { outline: 2px solid #fff; outline-offset: -4px; }

.filter-modal-actions {
  margin-top: 24px;
}
.filter-modal-actions :deep(.btn-primary) {
  width: 100%;
  margin: 0;
  box-sizing: border-box;
}

.gallery-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.tile {
  margin: 0;
  min-width: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
}
.art-button {
  display: block;
  width: 100%;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  background: #120f1f;
  overflow: hidden;
  cursor: pointer;
  transition: border-color 0.15s ease;
}
.art-button:not(:disabled):hover {
  border-color: color-mix(in srgb, var(--primary) 65%, transparent);
}
.art-button:disabled { cursor: default; }
.art-button:focus-visible, .art-dialog button:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 3px;
}
.preview {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 1;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
  border-radius: 0;
}
.placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: #120f1f;
  color: var(--color-secondary);
  font: 13px var(--font-display);
}
.tile-caption {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding-top: 8px;
}
.tile-title {
  display: block;
  width: 100%;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.25;
  text-transform: uppercase;
  color: var(--white);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tile-category {
  display: inline;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: none;
  font-size: 11px;
  line-height: 1.4;
  color: rgba(255, 255, 255, 0.52);
}

.gallery-cta {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 48px;
  padding-top: 32px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}
.gallery-cta h2 { margin: 0; color: #fff; font-size: 22px; line-height: 1.25; text-shadow: none; }
.gallery-cta p { margin: 8px 0 0; color: rgba(255, 255, 255, 0.6); font-size: 13px; line-height: 1.6; }

.art-dialog {
  width: min(540px, calc(100% - 32px));
  max-height: calc(100dvh - 32px);
  padding: 22px;
  box-sizing: border-box;
  overflow: auto;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(32, 16, 46, 0.97), rgba(18, 9, 28, 0.99));
  box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.08), 0 16px 48px rgba(0, 0, 0, 0.55);
  color: var(--white);
  touch-action: pan-y;
}
.art-dialog::backdrop { background: rgba(0, 0, 0, 0.82); }
.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 16px;
  padding-right: 36px;
}
.dialog-meta { min-width: 0; }
.dialog-header h2 {
  margin: 0;
  font-size: 20px;
  line-height: 1.2;
  text-transform: uppercase;
  overflow-wrap: anywhere;
}
.dialog-category {
  margin: 4px 0 0;
  font-size: 12px;
  line-height: 1.4;
  color: rgba(255, 255, 255, 0.56);
}
.dialog-stage {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 2px;
  background: #120f1f;
  overflow: hidden;
}
.enlarged-preview {
  max-height: calc(100dvh - 236px);
  object-fit: contain;
}
.drawing-navigation {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 16px;
}
.drawing-counter {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: rgba(255, 255, 255, 0.72);
  font-variant-numeric: tabular-nums;
}
.drawing-navigation :deep(.btn-secondary:disabled) {
  opacity: 0.3;
  cursor: default;
  transform: none;
}
@media (max-width: 400px) {
  .drawing-navigation { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .drawing-counter { grid-column: 1 / -1; grid-row: 1; text-align: center; }
}
@media (max-width: 575px) {
  .gallery-grid { gap: 12px; }
  .tile-caption { padding-top: 6px; }
  .tile-title { font-size: 13px; }
  .tile-category { font-size: 10px; }
  .panel-trigger { padding: 6px 2px; }
  .panel-meta { width: 100%; order: 3; }
  .art-dialog { padding: 18px; }
}
@media (min-width: 640px) { .gallery-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; } }
@media (min-width: 900px) {
  .gallery-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 22px; }
  .gallery-cta { flex-direction: row; align-items: center; justify-content: space-between; }
}
@media (prefers-reduced-motion: reduce) {
  .art-button { transition: none; }
}
</style>