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
  border: 2px solid rgba(255, 255, 255, 0.18);
  border-radius: 0;
  background: rgba(0, 0, 0, 0.25);
  color: #fff;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-align: left;
  cursor: pointer;
}

@media (hover: hover) {
  .select-trigger:hover {
    border-color: rgba(255, 255, 255, 0.45);
  }
}

.select.is-open .select-trigger {
  border-color: #fff;
}

.select-trigger:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

/* Pixel-Pfeil nach unten */
.select-caret {
  flex: none;
  width: 10px;
  height: 6px;
  background: currentColor;
  clip-path: polygon(
    0 0, 100% 0, 100% 33%, 80% 33%, 80% 66%, 60% 66%, 60% 100%,
    40% 100%, 40% 66%, 20% 66%, 20% 33%, 0 33%
  );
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
  padding: 0;
  list-style: none;
  border: 2px solid #fff;
  background: #17131f;
}

.select-option {
  padding: 10px 12px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.04em;
  cursor: pointer;
}

.select-option.is-active {
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}

.select-option.is-selected {
  color: #fff;
  box-shadow: inset 3px 0 0 #fff;
}

.select-option.is-disabled {
  opacity: 0.25;
  text-decoration: line-through;
  cursor: not-allowed;
}
</style>