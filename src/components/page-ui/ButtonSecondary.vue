<template>
  <button
    class="btn-secondary"
    :class="{ 'is-primary-active': primaryWhenActive && !disabled }"
    :disabled="disabled"
    @click="$emit('clicked')"
  >
    <slot></slot>
  </button>
</template>

<script setup lang="ts">
defineProps<{
  disabled?: boolean;
  primaryWhenActive?: boolean;
}>();

defineEmits(["clicked"]);
</script>

<style scoped>
.btn-secondary {
  display: flex;
  place-items: center;
  justify-content: center;
  gap: 4px;
  padding: 14px 18px;
  background: #29282d;
  color: rgba(255, 255, 255, 0.85);
  border: 2px solid rgba(255, 255, 255, 0.18);
  border-radius: 4px;
  /* Same shadows as the primary button: soft outer shadow, inner edge at the bottom */
  box-shadow:
    rgba(45, 35, 66, 0.4) 0 2px 4px,
    rgba(45, 35, 66, 0.3) 0 7px 13px -3px,
    rgba(0, 0, 0, 0.3) 0 -3px 0 inset;
  text-transform: uppercase;
  font-family: inherit;
  font-weight: 900;
  font-size: 16px;
  cursor: pointer;
  transition:
    color 0.2s ease,
    background 0.2s ease,
    border-color 0.2s ease,
    transform 0.15s ease,
    box-shadow 0.15s ease;
}

.btn-secondary:hover:not(:disabled) {
  color: #fff;
  border-color: var(--primary);
  transform: translateY(-2px);
}

.btn-secondary:active:not(:disabled) {
  transform: translateY(0);
  box-shadow:
    rgba(45, 35, 66, 0.4) 0 1px 2px,
    rgba(0, 0, 0, 0.3) 0 -1px 0 inset;
}

.btn-secondary.is-primary-active {
  background: var(--primary);
  border: 2px solid black;
  color: #fff;
  transition: all 0.3s ease-in-out;
  box-shadow:
    rgba(45, 35, 66, 0.4) 0 2px 4px,
    rgba(45, 35, 66, 0.3) 0 7px 13px -3px,
    rgba(0, 0, 0, 0.3) 0 -3px 0 inset;
}

.btn-secondary.is-primary-active:hover:not(:disabled) {
  filter: brightness(1.1);
  transform: translateY(-4px) scale(1.05);
}

.btn-secondary.is-primary-active:active:not(:disabled) {
  filter: brightness(1.1);
  transform: translateY(0) scale(1);
}

.btn-secondary:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

/* Disabled: flach (kein Schatten, kein Lift), Text und Rand bleiben lesbar */
.btn-secondary:disabled {
  background: rgba(255, 255, 255, 0.04);
  color: rgba(255, 255, 255, 0.45);
  border-color: rgba(255, 255, 255, 0.14);
  box-shadow: none;
  cursor: not-allowed;
}
</style>