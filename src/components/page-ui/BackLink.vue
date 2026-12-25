<template>
  <RouterLink :to="to" class="back-link" data-sfx="back">
    <Icon icon="pixel:angle-left-solid" class="icon" aria-hidden="true" />
    <span>{{ label }}</span>
  </RouterLink>
</template>

<script setup>
import { RouterLink } from "vue-router"
import { Icon } from "@iconify/vue"

defineProps({
  to: { type: [String, Object], default: "/" },
  label: { type: String, default: "Back" },
})
</script>

<style scoped>
.back-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  /* Tippfläche für den Daumen, auch wenn der Text klein ist */
  min-height: 44px;
  padding: 0 8px 0 0;
  color: rgba(255, 255, 255, 0.55);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-decoration: none;
  text-transform: uppercase;
  transition: color 0.15s ease;
}

.icon {
  font-size: 16px;
}

.back-link:hover,
.back-link:active {
  color: #fff;
}

.back-link:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
  border-radius: 4px;
}
</style>