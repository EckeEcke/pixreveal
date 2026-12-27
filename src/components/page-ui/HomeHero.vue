<template>
  <div class="hero-wrap">
    <section class="hero" aria-label="Play now or join with a code">
      <div class="left">
        <div class="demo">
          <PlayNowDemo />
        </div>

        <div class="play-group">
          <div class="play-text">
            <h2 class="title">Quick Game</h2>
            <p class="sub-title">Guess what it is as the pixels pop up</p>
          </div>

          <ButtonPrimary class="play-btn" data-sfx="click" @clicked="emit('play')">
            Play Now
          </ButtonPrimary>
        </div>
      </div>

      <div class="hero-divider" aria-hidden="true"></div>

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
  position: relative;
  overflow: hidden;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: stretch;
  gap: 24px;
  box-sizing: border-box;
  padding: 20px 18px;
  background: rgba(12, 8, 20, 0.72);
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.09);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 8px 24px rgba(0, 0, 0, 0.32);
  text-align: left;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.hero:hover {
  border-color: color-mix(in srgb, var(--primary) 45%, rgba(255, 255, 255, 0.18));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    0 10px 26px rgba(0, 0, 0, 0.38);
}

.left {
  position: relative;
  z-index: 2;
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
  padding: 6px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.35);
  border: 1px solid rgba(255, 255, 255, 0.09);
}

.play-group {
  display: contents;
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
  letter-spacing: 0.8px;
  text-transform: uppercase;
  color: #fff;
}

.sub-title {
  margin: 0;
  color: rgba(255, 255, 255, 0.65);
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

.hero-divider {
  display: none;
}

.code {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
  padding-top: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.code :first-child {
  margin-top: 0;
}

@container hero (min-width: 500px) {
  .left {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 18px;
  }

  .demo {
    --demo-size: 112px;
    align-self: center;
  }

  .play-group {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 14px;
    min-width: 0;
    flex: 1 1 auto;
  }

  .play-btn {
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

@container hero (min-width: 680px) {
  .hero {
    grid-template-columns: minmax(0, 1fr) 1px minmax(0, 1fr);
    gap: 28px;
    padding: 24px 28px;
  }

  .hero-divider {
    display: block;
    width: 1px;
    align-self: stretch;
    background: rgba(255, 255, 255, 0.08);
  }

  .code {
    padding-top: 0;
    border-top: none;
  }

  .demo {
    --demo-size: 96px;
  }
}

@container hero (min-width: 840px) {
  .left {
    gap: 20px;
  }

  .demo {
    --demo-size: 120px;
  }
}

@container hero (min-width: 1040px) {
  .hero {
    gap: 36px;
  }
}
</style>