<template>
  <div class="gallery-container">
    <button class="back-btn" aria-label="Go back" @click="$router.back()" data-sfx="back">
      <Icon icon="pixel:angle-left-solid" />
    </button>
    <header class="gallery-header">
      <div>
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
      <ButtonLinkPrimary link="/editor">Create pixel art</ButtonLinkPrimary>
    </header>

    <div v-if="isLoading" class="hint" role="status">
      <LoadingAnimation text="Loading user art..." />
    </div>
    <p v-else-if="loadFailed" class="hint" role="alert">
      Could not load user art. <button class="retry-link" @click="loadDrawings">Try again</button>
    </p>
    <p v-else-if="!userDrawings.length" class="hint">No user drawings found.</p>

    <div class="filter-wrapper" v-if="userDrawings.length">
      <section class="filter-panel" aria-label="Filter and sort">
        <div class="panel-header">
          <span class="panel-icon" aria-hidden="true"><Icon icon="pixel:filter" /></span>
          <div class="panel-title">
            <div class="panel-name">FILTER &amp; SORT</div>
            <div class="panel-sub">{{ visibleEntries.length === userDrawings.length ? `${userDrawings.length} drawings` : `${visibleEntries.length} of ${userDrawings.length} drawings` }}</div>
          </div>
          <ul class="badges" aria-label="Current selection">
            <li class="badge">
              <span class="badge-label">CATEGORY</span>
              <span class="badge-value">{{ activeCategory === "all" ? "All" : activeCategory }}</span>
            </li>
            <li class="badge">
              <span class="badge-label">SORT</span>
              <span class="badge-value">{{ sortMode === "newest" ? "Newest" : "A–Z" }}</span>
            </li>
          </ul>
          <button
            type="button"
            class="edit-btn"
            :aria-expanded="filterOpen"
            aria-controls="filter-body"
            data-sfx="click"
            @click="filterOpen = !filterOpen"
          >
            EDIT <Icon :icon="filterOpen ? 'pixel:chevron-up' : 'pixel:chevron-down'" aria-hidden="true" />
          </button>
        </div>

        <div v-show="filterOpen" id="filter-body" class="panel-body">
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
      </section>
    </div>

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
          <span class="tile-title">{{ entry.drawing.name }}</span>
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

    <dialog ref="artDialog" class="art-dialog" aria-labelledby="art-title" @click="closeOnBackdrop" @close="selectedIndex = null" @keydown.left.prevent="navigateDrawing(-1)" @keydown.right.prevent="navigateDrawing(1)" @keydown.esc.stop.prevent="artDialog.close()" @touchstart.passive="onTouchStart" @touchend.passive="onTouchEnd" @touchcancel.passive="touchStart = null">
      <template v-if="selectedDrawing">
        <header class="dialog-header">
          <div>
            <h2 id="art-title">{{ selectedDrawing.name }}</h2>
            <p class="tile-category">{{ selectedDrawing.category }}</p>
          </div>
          <button class="close-btn" type="button" aria-label="Close drawing" data-sfx="back" @click="artDialog.close()" autofocus>
            <Icon icon="pixel:window-close-solid" />
          </button>
        </header>
        <img class="preview enlarged-preview" :src="imageUrls[selectedIndex]" :alt="selectedDrawing.name" width="256" height="256" />
        <nav class="drawing-navigation" aria-label="Browse drawings">
          <ButtonSecondary :disabled="previousIndex === -1" data-sfx="click" @clicked="navigateDrawing(-1)">
            <Icon icon="pixel:angle-left-solid" />
          </ButtonSecondary>
          <span>{{ selectedPosition + 1 }} / {{ visibleIndices.length }}</span>
          <ButtonSecondary :disabled="nextIndex === -1" data-sfx="click" @clicked="navigateDrawing(1)">
            <Icon icon="pixel:angle-right-solid" />
          </ButtonSecondary>
        </nav>
      </template>
    </dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { Icon } from "@iconify/vue";
import { useConfigStore } from "@/stores/config";
import { useDrawingImageUrls } from "@/composables/useDrawingImageUrls";
import ButtonLinkPrimary from "@/components/page-ui/ButtonLinkPrimary.vue";
import ButtonSecondary from "@/components/page-ui/ButtonSecondary.vue";
import LoadingAnimation from "@/components/page-layout/LoadingAnimation.vue";
import SettingsSelect from "@/components/page-ui/SettingsSelect.vue";

const configStore = useConfigStore();
const isLoading = ref(false);
const loadFailed = ref(false);
const artDialog = ref(null);
const selectedIndex = ref(null);
const activeCategory = ref("all");
const sortMode = ref("newest");
const filterOpen = ref(false);
const userDrawings = computed(() =>
  Array.isArray(configStore.ugcDrawings) ? [...configStore.ugcDrawings].reverse() : [],
);
const { imageUrls, isGenerating } = useDrawingImageUrls(userDrawings);
const selectedDrawing = computed(() => selectedIndex.value === null ? null : userDrawings.value[selectedIndex.value]);

const categories = computed(() => {
  const counts = new Map();
  for (const drawing of userDrawings.value) {
    if (!drawing.category) continue;
    counts.set(drawing.category, (counts.get(drawing.category) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
});

const categoryOptions = computed(() => [
  { value: "all", label: `ALL (${userDrawings.value.length})` },
  ...categories.value.map((category) => ({
    value: category.name,
    label: `${category.name.toUpperCase()} (${category.count})`,
  })),
]);
const sortOptions = [
  { value: "newest", label: "NEWEST" },
  { value: "name", label: "A–Z" },
];

// Anzeigereihenfolge als Liste von Indizes in userDrawings (imageUrls nutzt dieselben Indizes)
const visibleEntries = computed(() => {
  const entries = userDrawings.value
    .map((drawing, index) => ({ drawing, index }))
    .filter(({ drawing }) => activeCategory.value === "all" || drawing.category === activeCategory.value);
  if (sortMode.value === "name") {
    entries.sort((a, b) => String(a.drawing.name ?? "").localeCompare(String(b.drawing.name ?? "")));
  }
  return entries;
});
const visibleIndices = computed(() => visibleEntries.value.map((entry) => entry.index));
const selectedPosition = computed(() =>
  selectedIndex.value === null ? -1 : visibleIndices.value.indexOf(selectedIndex.value),
);

const loadDrawings = async () => {
  isLoading.value = true;
  loadFailed.value = false;
  try {
    await configStore.fetchUgcDrawings();
    loadFailed.value = !configStore.ugcLoaded;
  } catch {
    loadFailed.value = true;
  } finally {
    isLoading.value = false;
  }
};
onMounted(loadDrawings);

// Blättern im Modal folgt dem aktuellen Filter und der Sortierung
const findAdjacent = (direction) => {
  if (selectedPosition.value === -1) return -1;
  for (let position = selectedPosition.value + direction; position >= 0 && position < visibleIndices.value.length; position += direction) {
    const index = visibleIndices.value[position];
    if (imageUrls.value[index]) return index;
  }
  return -1;
};
const previousIndex = computed(() => findAdjacent(-1));
const nextIndex = computed(() => findAdjacent(1));
const navigateDrawing = (direction) => {
  const index = findAdjacent(direction);
  if (index !== -1) selectedIndex.value = index;
};
// Wischen im Modal: nach links = nächste Zeichnung, nach rechts = vorherige
let touchStart = null;
const onTouchStart = (event) => {
  if (event.touches.length !== 1) {
    touchStart = null;
    return;
  }
  const touch = event.touches[0];
  touchStart = { x: touch.clientX, y: touch.clientY };
};
const onTouchEnd = (event) => {
  if (!touchStart) return;
  const touch = event.changedTouches[0];
  const dx = touch.clientX - touchStart.x;
  const dy = touch.clientY - touchStart.y;
  touchStart = null;
  // Nur klare, überwiegend horizontale Wischer zählen (Scrollen bleibt möglich)
  if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  navigateDrawing(dx < 0 ? 1 : -1);
};
const openDrawing = async (index) => {
  if (!imageUrls.value[index]) return;
  selectedIndex.value = index;
  await nextTick();
  artDialog.value?.showModal();
};
const closeOnBackdrop = (event) => {
  if (event.target !== artDialog.value) return;
  const bounds = artDialog.value.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
    artDialog.value.close();
  }
};
watch(userDrawings, () => {
  artDialog.value?.close();
  selectedIndex.value = null;
  activeCategory.value = "all";
});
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
  flex-wrap: wrap;
  align-items: start;
  justify-content: start;
  gap: 16px 24px;
  margin: 16px 0 28px;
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
  margin: 0 0 12px;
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
.gallery-hint { margin: 6px 0 0; color: var(--color-secondary); font-size: 13px; line-height: 1.5; }
.hint { margin-block: 24px; color: var(--color-secondary); }
.retry-link { color: var(--primary); font: inherit; text-decoration: underline; }

.filter-wrapper {
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  padding-top: 24px;
}

/* Filter-Panel (Optik wie das Game-Setup-Panel) */
.filter-panel {
  margin-bottom: 24px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(32, 16, 46, 0.95), rgba(18, 9, 28, 0.98));
  box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.08), 0 8px 24px rgba(0, 0, 0, 0.3);
}
.panel-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 14px;
  padding: 14px 16px;
}
.panel-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 44px;
  height: 44px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.04);
  color: var(--primary);
  font-size: 22px;
}
.panel-title { flex: 1 1 0; min-width: 0; }
.panel-name { color: #fff; font-size: 14px; font-weight: 800; letter-spacing: 0.04em; }
.panel-sub { margin-top: 2px; color: var(--color-secondary); font-size: 12px; }
.badges { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; list-style: none; }
.badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 11px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.25);
}
.badge-label { color: rgba(255, 255, 255, 0.5); font-size: 10px; font-weight: 700; letter-spacing: 0.06em; }
.badge-value { color: #fff; font-size: 12px; font-weight: 800; }
.edit-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex: none;
  margin-left: auto;
  padding: 9px 14px;
  border: 1px solid color-mix(in srgb, var(--primary) 45%, transparent);
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.25);
  color: #fff;
  font: inherit;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.06em;
  cursor: pointer;
}
.edit-btn svg { color: var(--primary); }
@media (hover: hover) {
  .edit-btn:hover { border-color: var(--primary); }
}
.edit-btn:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
.panel-body {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 18px 16px 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}
@media (max-width: 700px) {
  .badges { order: 3; width: 100%; }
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

/* Segmentleiste: 1:1 aus GameSettingsPanel */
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

@media (min-width: 700px) {
  .panel-body {
    display: grid;
    grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
    gap: 20px 24px;
  }
}

/* Kacheln */
.gallery-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.tile {
  margin: 0;
  min-width: 0;
  padding: 10px 10px 14px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
  transition: border-color 0.2s, background-color 0.2s, transform 0.2s;
}
.tile:has(.art-button:not(:disabled):hover) {
  border-color: color-mix(in srgb, var(--primary) 60%, transparent);
  background: color-mix(in srgb, var(--primary) 6%, transparent);
  transform: translateY(-2px);
}
.art-button {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: none;
  overflow: hidden;
  cursor: pointer;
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
  border-radius: 6px;
}
.placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: #120f1f;
  color: var(--color-secondary);
  font: 13px var(--font-display);
}
.tile-caption { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding: 12px 2px 0; }
.tile-title { font-size: 15px; font-weight: 700; text-transform: uppercase; color: var(--white); overflow-wrap: anywhere; }
.tile-category {
  display: inline-block;
  margin: 0;
  padding: 2px 8px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 4px;
  font-size: 11px;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.72);
}

/* Call-to-Action am Ende */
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

/* Modal */
.art-dialog {
  width: min(560px, calc(100% - 32px));
  max-height: calc(100dvh - 32px);
  padding: 20px;
  box-sizing: border-box;
  overflow: auto;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 8px;
  background: #120f1f;
  color: var(--white);
}
.art-dialog { touch-action: pan-y; }
.art-dialog::backdrop { background: rgba(0, 0, 0, 0.8); }
.dialog-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 16px; }
.dialog-header { padding-right: 32px; }
.dialog-header h2 { margin: 0 0 8px; font-size: 20px; overflow-wrap: anywhere; }
.enlarged-preview { max-height: calc(100dvh - 210px); object-fit: contain; }
.drawing-navigation { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 16px; font-size: 12px; }
.drawing-navigation :deep(.btn-secondary:disabled) {
  opacity: 0.3;
  cursor: default;
  transform: none;
}
@media (max-width: 400px) {
  .drawing-navigation { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .drawing-navigation > span { grid-column: 1 / -1; grid-row: 1; text-align: center; }
}
@media (max-width: 575px) {
  .tile { padding: 8px 8px 10px; }
  .tile-caption { gap: 6px; padding-top: 10px; }
  .tile-title { font-size: 13px; }
  .tile-category { font-size: 10px; padding: 1px 6px; }
  .panel-header { padding: 12px; }
  .panel-body { padding: 16px 12px 18px; }
}
@media (min-width: 640px) { .gallery-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; } }
@media (min-width: 900px) {
  .gallery-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px; }
  .gallery-cta { flex-direction: row; align-items: center; justify-content: space-between; }
}
@media (prefers-reduced-motion: reduce) {
  .tile { transition: none; }
  .tile:has(.art-button:not(:disabled):hover) { transform: none; }
}
</style>