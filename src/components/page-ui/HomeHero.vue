<template>
  <div class="hero-wrap">
    <section class="hero" aria-label="Play now or join with a code">
      <div class="head">
        <h1 class="title">Guess it before it's <span class="accent">revealed</span></h1>
        <p class="sub-title">Pixels pop up one by one. The faster you guess, the more you score.</p>
      </div>

      <div class="demo">
        <PlayNowDemo />
      </div>

      <div class="cta">
        <ButtonPrimary class="play-btn" data-sfx="click" @clicked="emit('play')">
          Play Quick Game
        </ButtonPrimary>
        <p class="meta">Solo · 10 drawings · about 1 min</p>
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
  position: relative;
  overflow: hidden;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  grid-template-areas:
    "demo head"
    "demo meta"
    "btn  btn"
    "code code";
  column-gap: 14px;
  box-sizing: border-box;
  padding: 16px;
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

.head {
  grid-area: head;
  align-self: end;
  min-width: 0;
}

.title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 800;
  line-height: 1.1;
  text-wrap: balance;
  color: #fff;
  text-align: left;
  text-transform: none;
}

.accent {
  color: color-mix(in srgb, var(--primary) 80%, #fff);
}

.sub-title,
.meta {
  margin: 0;
  font-family: var(--font-display);
  color: rgba(255, 255, 255, 0.65);
  line-height: 1.4;
}

.sub-title {
  display: none;
}

.meta {
  grid-area: meta;
  align-self: start;
  margin-top: 8px;
  font-size: 13px;
  text-wrap: balance;
}

.demo {
  --demo-size: 112px;
  grid-area: demo;
  align-self: center;
  display: flex;
  padding: 8px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.35);
  border: 1px solid rgba(255, 255, 255, 0.09);
}

.cta {
  display: contents;
}

.play-btn {
  grid-area: btn;
  justify-self: stretch;
  width: 100%;
  height: 48px;
  margin: 14px 0 0;
  font-size: 18px;
}

.code {
  grid-area: code;
  min-width: 0;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  text-align: center;
}

@container hero (min-width: 485px) {
  .hero {
    grid-template-areas:
      "demo head"
      "demo cta"
      "code code";
    row-gap: 12px;
  }

  .cta {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
    grid-area: cta;
    align-self: start;
  }

  .meta {
    margin-top: 0;
  }

  .play-btn {
    justify-self: start;
    width: auto;
    min-width: 200px;
    margin: 0;
  }
}

@container hero (min-width: 680px) {
  .hero {
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-areas:
      "demo head"
      "demo cta"
      "code code";
    column-gap: 28px;
    row-gap: 18px;
    padding: 24px 24px 0;
    text-align: left;
  }

  .head {
    align-self: end;
  }

  .cta {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
    grid-area: cta;
    align-self: start;
  }

  .meta {
    margin-top: 0;
    font-size: 14px;
  }

  .title {
    font-size: 34px;
  }

  .sub-title {
    display: block;
    margin-top: 10px;
    font-size: 16px;
  }

  .demo {
    --demo-size: 234px;
    padding: 12px;
  }

  .play-btn {
    justify-self: start;
    width: 240px;
    height: 52px;
    margin: 0;
    font-size: 20px;
  }

  .code {
    margin: 6px -24px 0;
    padding: 16px 24px;
    background: rgba(255, 255, 255, 0.03);
  }
}

@container hero (min-width: 900px) {
  .hero {
    column-gap: 48px;
    row-gap: 22px;
    padding: 28px 32px 0;
  }

  .cta {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }

  .title {
    font-size: 52px;
  }

  .sub-title {
    font-size: 18px;
  }

  .meta {
    margin-top: 0;
  }

  .code {
    margin: 6px -32px 0;
    padding: 16px 32px;
  }
}
</style>