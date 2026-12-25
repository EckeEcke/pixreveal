
<template>
  <div class="hero-wrap">
    <section class="hero" aria-label="Play now or join with a code">
      <div class="left">
        <div class="demo">
          <PlayNowDemo />
        </div>

        <div class="play-text">
          <h2 class="title">Quick Game</h2>
          <p class="sub-title">Guess what it is as the pixels pop up</p>
        </div>

        <ButtonPrimary class="play-btn" data-sfx="click" @clicked="emit('play')">
          Play Now
        </ButtonPrimary>
      </div>

      <div class="code">
        <HomeCodePanel />
      </div>
    </section>
  </div>
</template>

<script setup>
import PlayNowDemo from "@/components/page-ui/PlayNowDemo.vue"
import ButtonPrimary from "@/components/page-ui/ButtonPrimary.vue"
import HomeCodePanel from "@/components/page-ui/HomeCodePanel.vue"

const emit = defineEmits(["play"])
</script>

<style scoped>
.hero-wrap {
  container: hero / inline-size;
  width: 100%;
}

.hero {
  --left-block-width: 10px;

  position: relative;
  overflow: hidden;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 28px;
  box-sizing: border-box;
  padding: 20px 16px 20px calc(16px + var(--left-block-width));

  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(12px);
  border-radius: 8px;

  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    inset 0 -1px 0 rgba(0, 0, 0, 0.35),
    0 8px 24px rgba(0, 0, 0, 0.35);

  text-align: left;
}

.hero::before {
  content: "";
  position: absolute;
  z-index: 0;
  top: 0;
  left: 0;
  height: 100%;
  width: var(--left-block-width);

  background-color: var(--primary);
  opacity: 0.7;
  transition: all 0.3s ease;
}

/* Pixel background */
.hero::after {
  content: "";
  position: absolute;
  z-index: 0;
  inset: 0;

  background-color: var(--primary);

  -webkit-mask-image: url("/assets/images/pixel-background.svg");
  mask-image: url("/assets/images/pixel-background.svg");

  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;

  -webkit-mask-position: calc(100% + 60px) calc(100% + 60px);
  mask-position: calc(100% + 60px) calc(100% + 60px);

  -webkit-mask-size: min(70%, 420px) auto;
  mask-size: min(70%, 420px) auto;

  opacity: 0.08;
  pointer-events: none;
  transition: opacity 0.3s ease;
}

.hero:hover::after {
  opacity: 0.2;
}

.hero:hover {
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    0 0 20px color-mix(in srgb, var(--primary) 55%, transparent);
}

.hero:hover::before {
  opacity: 1;
}

.left,
.code {
  position: relative;
  z-index: 1;
}

.left {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  grid-template-rows: auto auto;
  column-gap: 16px;
  row-gap: 16px;
  align-items: center;
  min-width: 0;
}

.demo {
  --demo-size: 96px;

  grid-column: 1;
  grid-row: 1;
  flex: 0 0 auto;
  display: flex;
}

.play-text {
  grid-column: 2;
  grid-row: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 1px;
  text-transform: uppercase;
  text-shadow: none;
  color: #fff;
}

.sub-title {
  margin: 0;
  color: #ffffffb0;
  font-size: 14px;
  font-family: var(--font-display);
  line-height: 1.35;
}

.play-btn {
  grid-column: 1 / -1;
  grid-row: 2;
  width: 100%;
  height: 44px;
  margin: 0;
  font-size: 16px;
}

.code {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

/* Kachel ab 500px */
@container hero (min-width: 500px) {
  .left {
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-rows: auto auto;
    column-gap: 18px;
    row-gap: 12px;
    align-items: start;
  }

  .demo {
    --demo-size: 112px;

    grid-column: 1;
    grid-row: 1 / -1;
    align-self: stretch;
    align-items: center;
  }

  .play-text {
    grid-column: 2;
    grid-row: 1;
  }

  .play-btn {
    grid-column: 2;
    grid-row: 2;
    align-self: end;
    width: fit-content;
    min-width: 152px;
    padding: 0 24px;
  }
}

@container hero (min-width: 576px) {
  .title {
    font-size: 26px;
  }
}

/* Kachel ab 840px */
@container hero (min-width: 840px) {
  .hero {
    --left-block-width: 12px;

    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 28px;
    padding: 24px 28px 24px calc(28px + var(--left-block-width));
  }

  .left {
    grid-template-rows: 1fr auto;
    column-gap: 20px;
  }

  .demo {
    --demo-size: 120px;
  }
}

/* Sehr breite Kachel */
@container hero (min-width: 1040px) {
  .hero {
    gap: 48px;
  }
}
</style>
