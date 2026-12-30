<!-- GetReady.vue -->
<template>
  <div class="get-ready">
    <p class="title">WHAT IS IT?</p>
    <div class="count-slot">
      <Transition name="pop" mode="out-in">
        <span :key="current" class="count">{{ current }}</span>
      </Transition>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from "vue";
import { useSoundStore } from "@/stores/sound";

const emit = defineEmits(["done"]);

const steps = ["3", "2", "1", "GO!"];
const current = ref("");

const INTERVAL = 800;

const soundStore = useSoundStore();
soundStore.playSound("correct");

// Track every scheduled timeout so we can cancel them all on unmount
const timers = [];
const scheduleTimeout = (fn, delay) => {
  const id = setTimeout(fn, delay);
  timers.push(id);
  return id;
};

onMounted(() => {
  scheduleTimeout(() => {
    steps.forEach((step, i) => {
      scheduleTimeout(() => {
        current.value = step;
        soundStore.playSound(step === "GO!" ? "buzz" : "timer");
      }, i * INTERVAL);
    });

    scheduleTimeout(() => emit("done"), steps.length * INTERVAL);
  }, 250);
});

onUnmounted(() => {
  timers.forEach(clearTimeout);
  timers.length = 0;
});
</script>

<style scoped>
.get-ready {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 24px;
  padding: 16px;
  box-sizing: border-box;
  z-index: 99999;
  background: #0d001aaa;
  backdrop-filter: blur(4px);
  user-select: none;
  -webkit-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
}

.title {
  margin: 0;
  font-family: "8bit", sans-serif;
  font-size: clamp(24px, 7vw, 40px);
  font-weight: 900;
  letter-spacing: 2px;
  text-align: center;
  color: #fff;
  text-shadow: 0 0 12px #b44fff;
}

/* Feste Höhe, damit der Titel beim Zahlenwechsel nicht springt */
.count-slot {
  height: 144px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.count {
  font-family: "8bit", sans-serif;
  font-size: 120px;
  font-weight: 900;
  line-height: 1.2;
  text-transform: uppercase;
  letter-spacing: 4px;
  color: #fff;
  text-shadow: 0 0 20px #b44fff, 0 0 60px #b44fff;
  display: block;
}

.pop-enter-active {
  animation: pop-in 0.3s ease-out;
}
.pop-leave-active {
  animation: pop-out 0.2s ease-in;
}
</style>