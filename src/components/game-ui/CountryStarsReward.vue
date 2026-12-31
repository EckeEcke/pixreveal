<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from "vue";
import { Icon } from "@iconify/vue";
import { useSoundStore } from "@/stores/sound";
import { getCountryName, getFlagUrl } from "@/composables/useCountryStars";

const props = defineProps<{
  points: number;
  // undefined = Antwort steht noch aus
  reward?: { country: string; total: number } | null;
  active: boolean;
  source: () => HTMLElement | null | undefined;
}>();

const soundStore = useSoundStore();

const START_DELAY = 1200; // Percentile zuerst hochzählen lassen
const FLIGHT_START = 450;
const FLIGHT_DURATION = 700;
const STAGGER = 110;
const MAX_STARS = 10;

const flagRef = ref<HTMLImageElement | null>(null);
const isVisible = ref(false);
const isFinished = ref(false);
const isBumping = ref(false);
const displayTotal = ref(0);
const flyingStars = ref<number[]>([]);
const starElements = new Map<number, HTMLElement>();

const timers: number[] = [];
const animations: Animation[] = [];
let hasStarted = false;

const later = (callback: () => void, delay: number) => {
  timers.push(window.setTimeout(callback, delay));
};

const countryName = computed(() =>
  props.reward ? getCountryName(props.reward.country) : "",
);

const setStarElement = (id: number, element: unknown) => {
  if (element instanceof HTMLElement) starElements.set(id, element);
  else starElements.delete(id);
};

const getCenter = (element: Element) => {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};

const finish = () => {
  if (!props.reward) return;
  displayTotal.value = props.reward.total;
  isFinished.value = true;
};

const flyStars = async () => {
  const source = props.source();
  const target = flagRef.value;
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  if (!source || !target || !props.reward || reducedMotion) {
    finish();
    return;
  }

  const count = Math.min(MAX_STARS, props.points);
  const oldTotal = props.reward.total - props.points;
  let landed = 0;

  flyingStars.value = Array.from({ length: count }, (_, index) => index);
  await nextTick();

  const from = getCenter(source);
  const to = getCenter(target);

  flyingStars.value.forEach((id) => {
    const element = starElements.get(id);
    if (!element) return;

    // Abwechselnd links und rechts ausschwingen
    const spread = (id % 2 === 0 ? 1 : -1) * (40 + (id % 5) * 18);
    const midX = (from.x + to.x) / 2 + spread;
    const midY = (from.y + to.y) / 2 - 30;

    const animation = element.animate(
      [
        { transform: `translate(${from.x}px, ${from.y}px) scale(0.4)`, opacity: 0 },
        { transform: `translate(${midX}px, ${midY}px) scale(1.2)`, opacity: 1 },
        { transform: `translate(${to.x}px, ${to.y}px) scale(0.6)`, opacity: 1 },
      ],
      {
        duration: FLIGHT_DURATION,
        delay: id * STAGGER,
        easing: "ease-in",
        fill: "both",
      },
    );

    animations.push(animation);

    animation.onfinish = () => {
      element.style.visibility = "hidden";
      landed += 1;
      displayTotal.value = Math.round(oldTotal + (props.points * landed) / count);
      soundStore.playSound("partyCorrect");

      isBumping.value = true;
      later(() => (isBumping.value = false), 80);

      if (landed === count) {
        flyingStars.value = [];
        finish();
      }
    };
  });
};

watch(
  () => [props.active, props.reward] as const,
  ([active, reward]) => {
    if (!active || !reward || hasStarted) return;
    hasStarted = true;
    displayTotal.value = reward.total - props.points;

    later(() => {
      isVisible.value = true;
      later(flyStars, FLIGHT_START);
    }, START_DELAY);
  },
  { immediate: true },
);

onUnmounted(() => {
  timers.forEach((timer) => window.clearTimeout(timer));
  animations.forEach((animation) => {
    animation.onfinish = null;
    animation.cancel();
  });
});
</script>

<template>
  <div class="country-reward" :class="{ visible: isVisible }">
    <div class="counter" :class="{ bump: isBumping }">
      <img
        v-if="reward"
        ref="flagRef"
        class="flag"
        :src="getFlagUrl(reward.country)"
        alt=""
        width="36"
        height="26"
      />
      <Icon icon="pixel:star-solid" class="counter-star" />
      <span class="total">{{ displayTotal.toLocaleString("en-US") }}</span>
    </div>

    <p class="caption" :class="{ visible: isFinished }" aria-live="polite">
      <template v-if="isFinished">+{{ points }} for {{ countryName }}</template>
    </p>

    <Teleport to="body">
      <span
        v-for="id in flyingStars"
        :key="id"
        :ref="(element) => setStarElement(id, element)"
        class="flying-star"
        aria-hidden="true"
      >
        <Icon icon="pixel:star-solid" />
      </span>
    </Teleport>
  </div>
</template>

<style scoped>
.country-reward {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  margin: 16px 0;
  opacity: 0;
  transform: translateY(8px);
  transition: opacity 0.3s, transform 0.3s;
}

.country-reward.visible {
  opacity: 1;
  transform: none;
}

.counter {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 24px;
  font-weight: 900;
  font-variant-numeric: tabular-nums;
  color: #fff;
  transition: transform 0.08s ease-out;
}

.counter.bump {
  transform: scale(1.12);
}

.flag {
  width: 36px;
  height: 26px;
  object-fit: cover;
  border-radius: 3px;
}

.counter-star {
  color: var(--neon-yellow);
}

.caption {
  min-height: 1.4em;
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.7);
  opacity: 0;
  transition: opacity 0.3s;
}

.caption.visible {
  opacity: 1;
}

/* Die Sterne werden per Transform von links oben aus positioniert */
.flying-star {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 10000;
  width: 24px;
  height: 24px;
  margin: -12px 0 0 -12px;
  font-size: 24px;
  line-height: 1;
  color: var(--neon-yellow);
  filter: drop-shadow(0 0 6px var(--neon-yellow));
  pointer-events: none;
}
</style>