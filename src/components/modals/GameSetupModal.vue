<template>
  <ModalWrapper v-if="open" @close="closeModal">
    <button
      type="button"
      aria-label="Close game setup"
      data-sfx="back"
      class="close-btn"
      @click="closeModal"
    >
      <Icon icon="pixel:window-close-solid" />
    </button>

    <h2>GAME SETUP</h2>

    <div class="settings-inner">
      <section class="setting-group drawing-mix-setting">
        <div class="setting-heading">
          <span class="selection-label">DRAWING MIX</span>
          <span class="setting-hint hint-optional">CHOOSE YOUR VIBE</span>
        </div>
        <div class="segment segment-3">
          <label
            v-for="preset in presets"
            :key="preset.value"
            class="segment-item"
            :class="{
              'is-selected': configStore.activePreset === preset.value,
              'is-disabled': isPresetDisabled(preset.value),
            }"
          >
            <input
              type="radio"
              name="preset"
              :value="preset.value"
              :checked="configStore.activePreset === preset.value"
              :disabled="isPresetDisabled(preset.value)"
              @change="setPreset(preset.value)"
            />
            <span class="segment-label">{{ preset.label }}</span>
          </label>
        </div>
      </section>

      <div class="pair">
        <section class="setting-group rounds-setting">
          <div class="setting-heading">
            <span class="selection-label">ROUNDS</span>
          </div>
          <SettingsSelect
            :model-value="configStore.maxRounds"
            :options="roundOptions"
            aria-label="Rounds"
            @update:model-value="setRounds"
          />
        </section>

        <section class="setting-group round-time-setting">
          <div class="setting-heading">
            <span class="selection-label">ROUND TIME</span>
          </div>
          <SettingsSelect
            :model-value="configStore.revealTime"
            :options="timeOptions"
            aria-label="Round time"
            @update:model-value="setRevealTime"
          />
        </section>
      </div>

      <div class="user-art-row">
        <label
          class="check"
          :class="{ 'is-disabled': configStore.ugcLoading && configStore.includeUgc }"
        >
          <input
            type="checkbox"
            :checked="configStore.includeUgc"
            :disabled="configStore.ugcLoading && configStore.includeUgc"
            @change="setUserArt($event.target.checked)"
          />
          <span class="check-box" aria-hidden="true"></span>
          <span class="check-text">INCLUDE USER ART</span>
        </label>
        <LoadingAnimation
          v-if="configStore.ugcLoading && configStore.includeUgc"
          size="small"
          aria-label="Loading user art"
        />
      </div>
    </div>

    <div class="setup-modal-actions">
      <ButtonPrimary
        data-sfx="click"
        class="btn-primary"
        @clicked="closeModal"
      >
        DONE
      </ButtonPrimary>
    </div>
  </ModalWrapper>
</template>

<script setup>
import { onBeforeUnmount, onMounted } from "vue"
import { Icon } from "@iconify/vue"
import { useConfigStore, PRESETS } from "@/stores/config"
import { useSoundStore } from "@/stores/sound"
import drawings from "@/data/drawings.json"
import ModalWrapper from "@/components/modals/ModalWrapper.vue"
import SettingsSelect from "@/components/page-ui/SettingsSelect.vue"
import LoadingAnimation from "@/components/page-layout/LoadingAnimation.vue"
import ButtonPrimary from "@/components/page-ui/ButtonPrimary.vue"

const props = defineProps({
  open: { type: Boolean, required: true },
  roundOptions: { type: Array, required: true },
  timeOptions: { type: Array, required: true },
})

const emit = defineEmits(["close"])

const configStore = useConfigStore()
const soundStore = useSoundStore()

const presets = [
  { label: "GENERAL", value: "general" },
  { label: "MIXED", value: "all" },
  { label: "NERDY", value: "nerdy" },
]

const closeModal = () => {
  emit("close")
}

const isPresetDisabled = (presetKey) => {
  const categories = PRESETS[presetKey.toUpperCase()]

  if (!categories) return false

  const pool = configStore.includeUgc
    ? drawings.concat(configStore.ugcDrawings)
    : drawings

  const availableCount = pool.filter((drawing) =>
    categories.includes(drawing.category)
  ).length

  return availableCount < configStore.maxRounds * 4
}

const setPreset = (presetKey) => {
  soundStore.playSound("click")
  configStore.setPreset(presetKey)
}

const setRounds = (amount) => {
  soundStore.playSound("click")
  configStore.maxRounds = amount
}

const setRevealTime = (duration) => {
  soundStore.playSound("click")
  configStore.revealTime = duration
}

const setUserArt = (value) => {
  soundStore.playSound("click")
  void configStore.setIncludeUgc(Boolean(value))
}

const onKeydown = (event) => {
  if (event.key === "Escape" && props.open) {
    closeModal()
  }
}

onMounted(() => {
  window.addEventListener("keydown", onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown)
})
</script>

<style scoped>
h2 {
  margin-bottom: calc(0.83em + 8px);
}

:deep(.modal) {
  max-width: 540px;
}

:deep(.modal-content) {
  overflow: visible;
}

.settings-inner {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.setting-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.setting-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  min-height: 20px;
}

.selection-label {
  color: var(--primary);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  white-space: nowrap;
}

.setting-hint {
  color: rgba(255, 255, 255, 0.35);
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.segment {
  display: grid;
  border: 2px solid rgba(255, 255, 255, 0.18);
  background: rgba(0, 0, 0, 0.25);
}

.segment-3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.segment-item {
  position: relative;
  min-width: 0;
  cursor: pointer;
}

.segment-item + .segment-item {
  border-left: 2px solid rgba(255, 255, 255, 0.1);
}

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
  .segment-item:not(.is-disabled):not(.is-selected):hover .segment-label {
    background: rgba(255, 255, 255, 0.06);
    color: #fff;
  }
}

.segment-item.is-selected .segment-label {
  background: var(--primary);
  color: #fff;
}

.segment-item.is-disabled {
  cursor: not-allowed;
}

.segment-item.is-disabled .segment-label {
  opacity: 0.25;
  text-decoration: line-through;
}

.segment-item input:focus-visible + .segment-label {
  outline: 2px solid #fff;
  outline-offset: -4px;
}

.pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.user-art-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 28px;
}

.check {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}

.check input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}

.check-box {
  position: relative;
  flex: none;
  width: 20px;
  height: 20px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.45);
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.45);
  transition: border-color 0.15s ease, background 0.15s ease;
}

.check-box::after {
  content: "";
  position: absolute;
  inset: 3px;
  background: var(--primary);
  clip-path: polygon(14% 46%, 0 61%, 38% 100%, 100% 18%, 84% 4%, 37% 66%);
  transform: scale(0);
}

.check input:checked + .check-box {
  border-color: var(--primary);
  background: color-mix(in srgb, var(--primary) 12%, transparent);
}

.check input:checked + .check-box::after {
  transform: scale(1);
}

.check input:focus-visible + .check-box {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.check-text {
  color: rgba(255, 255, 255, 0.7);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.05em;
  white-space: nowrap;
}

@media (hover: hover) {
  .check:not(.is-disabled):hover .check-box {
    border-color: #fff;
  }
  .check:not(.is-disabled):hover .check-text {
    color: #fff;
  }
}

.check.is-disabled {
  cursor: not-allowed;
  opacity: 0.4;
}

.setup-modal-actions {
  margin-top: 24px;
}

.setup-modal-actions :deep(.btn-primary) {
  width: 100%;
  margin: 0;
  box-sizing: border-box;
}

@media (max-width: 480px) {
  .settings-inner {
    gap: 16px;
  }

  .hint-optional {
    display: none;
  }
}
</style>