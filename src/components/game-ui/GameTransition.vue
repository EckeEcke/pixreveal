<template>
  <div class="game-transition">
    <div class="line">
      <Transition name="slide-left">
        <span v-if="showFirst" class="word">{{ first }}</span>
      </Transition>
    </div>
    <div class="line">
      <Transition name="slide-right">
        <span v-if="showSecond" class="word accent">{{ second }}</span>
      </Transition>
    </div>
    <div v-if="text" class="subline">
      <Transition name="rise">
        <span v-if="showText" class="subtitle">{{ text }}</span>
      </Transition>
    </div>
  </div>
</template>

<script setup>
import { useSoundStore } from "@/stores/sound";
import { ref, onMounted, onUnmounted } from "vue";

const props = defineProps({
  first: String,
  second: String,
  // Optionale Erklärung unter der Überschrift
  text: String,
  isShort: Boolean,
});

const emit = defineEmits(["done"]);

const soundStore = useSoundStore();

const showFirst = ref(false);
const showSecond = ref(false);
const showText = ref(false);

const timers = [];
const scheduleTimeout = (fn, delay) => {
  timers.push(setTimeout(fn, delay));
};

onMounted(() => {
  const firstDelay = props.isShort ? 100 : 200;
  const secondDelay = props.isShort ? 300 : 700;
  const textDelay = secondDelay + 300;

  // Mit Text bleibt die Transition länger stehen, damit man ihn lesen kann
  let doneDelay = props.isShort ? 600 : 1200;
  if (props.text) doneDelay = textDelay + 1100;

  scheduleTimeout(() => {
    showFirst.value = true;
    soundStore.playSound("punch");
  }, firstDelay);

  scheduleTimeout(() => {
    showSecond.value = true;
    soundStore.playSound("punch");
  }, secondDelay);

  if (props.text) {
    scheduleTimeout(() => (showText.value = true), textDelay);
  }

  scheduleTimeout(() => emit("done"), doneDelay);
});

onUnmounted(() => {
  timers.forEach(clearTimeout);
  timers.length = 0;
});
</script>

<style scoped>
.game-transition {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  z-index: 99999;
  background: #0d001aaa;
  backdrop-filter: blur(4px);
  text-transform: uppercase;
  user-select: none;
  -webkit-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
}

.line {
  height: 90px;
  display: flex;
  align-items: center;
  @media (min-width: 576px) {
    height: 130px;
  }
}

.word {
  display: block;
  font-family: inherit;
  font-size: 70px;
  font-weight: 900;
  letter-spacing: 12px;
  color: #fff;
  text-shadow:
    0 0 20px #b44fff,
    0 0 60px #b44fff;
  @media (min-width: 576px) {
    font-size: 100px;
  }
}

.word.accent {
  color: #ff2d78;
  text-shadow:
    0 0 20px #ff2d78,
    0 0 60px #ff2d78;
}

/* Feste Höhe, damit die Überschrift beim Einblenden nicht springt */
.subline {
  min-height: 64px;
  margin-top: 16px;
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.subtitle {
  display: block;
  font-size: clamp(20px, 5.5vw, 32px);
  font-weight: 900;
  letter-spacing: 3px;
  text-align: center;
  color: #fbbf24;
  text-shadow: 0 2px 0 #000;
}

.slide-left-enter-active,
.slide-right-enter-active {
  transition: all 0.5s cubic-bezier(0.22, 1, 0.36, 1);
}

.slide-left-enter-from {
  transform: translateX(-120px);
  opacity: 0;
}

.slide-right-enter-from {
  transform: translateX(120px);
  opacity: 0;
}

.rise-enter-active {
  transition: all 0.3s ease-out;
}

.rise-enter-from {
  transform: translateY(12px);
  opacity: 0;
}
</style>