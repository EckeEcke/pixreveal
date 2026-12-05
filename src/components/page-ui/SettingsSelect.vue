<template>
  <div ref="root" class="select" :class="{ 'is-open': open }">
    <button
      type="button"
      class="select-trigger"
      role="combobox"
      aria-haspopup="listbox"
      :aria-label="ariaLabel"
      :aria-expanded="open"
      :aria-controls="listId"
      :aria-activedescendant="open && activeIndex >= 0 ? optionId(activeIndex) : undefined"
      @click="open ? closeList() : openList()"
      @keydown="onKeydown"
    >
      <span class="select-value">{{ currentLabel }}</span>
      <span class="select-caret" aria-hidden="true"></span>
    </button>

    <ul v-if="open" :id="listId" class="select-list" role="listbox" tabindex="-1">
      <li
        v-for="(opt, i) in options"
        :id="optionId(i)"
        :key="opt.value"
        class="select-option"
        :class="{
          'is-selected': i === selectedIndex,
          'is-active': i === activeIndex,
          'is-disabled': opt.disabled
        }"
        role="option"
        :aria-selected="i === selectedIndex"
        :aria-disabled="opt.disabled || undefined"
        @mousedown.prevent
        @mouseenter="!opt.disabled && (activeIndex = i)"
        @click="choose(i)"
      >
        {{ opt.label }}
      </li>
    </ul>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from "vue"

const props = defineProps({
  modelValue: { type: [Number, String], default: null },
  options: { type: Array, required: true }, // [{ value, label, disabled? }]
  ariaLabel: { type: String, default: undefined },
})
const emit = defineEmits(["update:modelValue"])

const root = ref(null)
const open = ref(false)
const activeIndex = ref(-1)
const uid = Math.random().toString(36).slice(2, 8)
const listId = `select-list-${uid}`
const optionId = (i) => `select-opt-${uid}-${i}`

const selectedIndex = computed(() =>
  props.options.findIndex((o) => o.value == props.modelValue)
)
const currentLabel = computed(() => props.options[selectedIndex.value]?.label ?? "")

const isEnabled = (i) => !props.options[i]?.disabled

const nextEnabled = (from, dir) => {
  const n = props.options.length
  let i = from
  for (let c = 0; c < n; c++) {
    i += dir
    if (i < 0 || i >= n) return from
    if (isEnabled(i)) return i
  }
  return from
}

const openList = () => {
  open.value = true
  activeIndex.value = selectedIndex.value >= 0 ? selectedIndex.value : nextEnabled(-1, 1)
}
const closeList = () => {
  open.value = false
}
const choose = (i) => {
  if (!isEnabled(i)) return
  emit("update:modelValue", props.options[i].value)
  closeList()
}

const onKeydown = (e) => {
  switch (e.key) {
    case "ArrowDown":
      e.preventDefault()
      open.value ? (activeIndex.value = nextEnabled(activeIndex.value, 1)) : openList()
      break
    case "ArrowUp":
      e.preventDefault()
      open.value ? (activeIndex.value = nextEnabled(activeIndex.value, -1)) : openList()
      break
    case "Home":
      if (open.value) {
        e.preventDefault()
        activeIndex.value = nextEnabled(-1, 1)
      }
      break
    case "End":
      if (open.value) {
        e.preventDefault()
        activeIndex.value = nextEnabled(props.options.length, -1)
      }
      break
    case "Enter":
    case " ":
      e.preventDefault()
      open.value ? choose(activeIndex.value) : openList()
      break
    case "Escape":
      if (open.value) {
        e.preventDefault()
        e.stopPropagation()
        closeList()
      }
      break
    case "Tab":
      closeList()
      break
  }
}

const onPointerDown = (e) => {
  if (open.value && root.value && !root.value.contains(e.target)) closeList()
}
onMounted(() => document.addEventListener("pointerdown", onPointerDown))
onBeforeUnmount(() => document.removeEventListener("pointerdown", onPointerDown))
</script>

<style scoped>
.select {
  position: relative;
  width: 100%;
}

.select-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  min-height: 40px;
  padding: 0 12px;
  border: 2px solid rgba(255, 255, 255, 0.16);
  border-radius: 4px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.035), transparent),
    rgba(0, 0, 0, 0.35);
  color: #fff;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background 0.15s ease,
    box-shadow 0.15s ease;
}

@media (hover: hover) {
  .select-trigger:hover {
    border-color: rgba(255, 255, 255, 0.42);
  }
}

.select.is-open .select-trigger {
  border-color: var(--primary);
  background: rgba(0, 0, 0, 0.48);
  box-shadow: 0 0 0 1px rgba(255, 77, 0, 0.16);
}

.select-trigger:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 3px;
}

/* Pixel-Pfeil nach unten */
.select-caret {
  flex: none;
  width: 10px;
  height: 6px;
  background: var(--primary);
  clip-path: polygon(
    0 0, 100% 0, 100% 33%, 80% 33%, 80% 66%, 60% 66%, 60% 100%,
    40% 100%, 40% 66%, 20% 66%, 20% 33%, 0 33%
  );
  transition: transform 0.15s ease;
}

.select.is-open .select-caret {
  transform: scaleY(-1);
}

.select-list {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  z-index: 20;
  margin: 0;
  padding: 4px;
  list-style: none;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 5px;
  background: linear-gradient(180deg, #1d1e22, #151619);
  box-shadow:
    0 12px 28px rgba(0, 0, 0, 0.55),
    inset 0 1px rgba(255, 255, 255, 0.06);
}

.select-option {
  padding: 10px 11px;
  border-radius: 3px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.04em;
  cursor: pointer;
  transition:
    background 0.12s ease,
    color 0.12s ease,
    box-shadow 0.12s ease;
}

.select-option.is-active:not(.is-disabled):not(.is-selected),
.select-option:not(.is-disabled):not(.is-selected):hover {
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}

.select-option.is-selected {
  border-radius: 0 3px 3px 0;
  color: #fff;
  background: rgba(255, 255, 255, 0.12);
  box-shadow: inset 3px 0 0 var(--primary);
}

.select-option.is-disabled {
  opacity: 0.25;
  text-decoration: line-through;
  cursor: not-allowed;
}
</style>