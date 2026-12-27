<template>
  <div>
  <HeaderApp />
  <div class="content-page">
    <div class="content-view">
      <div class="content-wrapper">
        <slot></slot>
      </div>
    </div>
    <FooterApp />
  </div>

  </div>
</template>

<script setup>
import FooterApp from "@/components/page-layout/FooterApp.vue";
import HeaderApp from "@/components/page-layout/HeaderApp.vue";
</script>

<style scoped>
.content-page {
  width: 100%;
}

.content-view {
  position: relative;
  display: flex;
  flex-direction: column;
  max-width: 700px;
  margin: 32px auto;
  line-height: 1.6;
  padding: 8px 0 24px;
  width: 100%;
  box-sizing: border-box;
}

/* Ab 576px: Karte mit Hintergrund, Rand und Glanz-Effekt (mobil nur der Inhalt) */
@media (min-width: 576px) {
  .content-view {
    background: radial-gradient(circle at 50% 50%, rgba(168, 85, 247, 0.12), transparent 50%), linear-gradient(135deg, rgba(32, 16, 46, 0.95), rgba(18, 9, 28, 0.98));
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.08);
    box-shadow:
      inset 0 1px 1px rgba(255, 255, 255, 0.15),
      0 8px 32px rgba(0, 0, 0, 0.4);
    padding: 32px;
    border-radius: 8px;
    overflow: hidden;
  }

  .content-view::after {
    content: "";
    position: absolute;
    top: -50%;
    left: -60%;
    width: 30%;
    height: 300%;
    background: rgba(255, 255, 255, 0.2);
    transform: rotate(30deg);
    animation: shine 4s forwards;
    pointer-events: none;
  }
}

@media (min-width: 1024px) {
  .content-view {
    max-width: 1000px;
  }
}

.content-wrapper {
  position: relative;
}
</style>