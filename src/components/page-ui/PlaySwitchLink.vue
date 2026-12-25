<template>
  <p class="switch-link">
    {{ text }}
    <RouterLink :to="to" data-sfx="click">{{ linkText }}</RouterLink>
  </p>
</template>

<script setup>
import { RouterLink } from "vue-router"

defineProps({
  text: { type: String, required: true },
  to: { type: String, required: true },
  linkText: { type: String, required: true },
})
</script>

<style scoped>
.switch-link {
  margin: 16px 0 0;
  color: rgba(255, 255, 255, 0.55);
  font-size: 14px;
  line-height: 1.5;
  text-align: center;
}

.switch-link a {
  color: #fff;
  font-weight: 700;
  text-decoration: none;
}

.switch-link a:hover,
.switch-link a:focus-visible {
  text-decoration: underline;
}
</style>