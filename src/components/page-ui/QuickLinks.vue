<template>
  <section class="quick-links" aria-labelledby="quick-links-title">
    <h2 id="quick-links-title" class="title">Quick Links</h2>
    <p class="subtitle">Explore more features</p>

    <ul class="grid">
      <li>
        <button type="button" class="tile" data-sfx="click" @click="openManual">
          <Icon icon="pixel:book" class="tile-icon icon-blue" />
          <span class="tile-label">How to Play</span>
          <span class="tile-sub">Game basics</span>
        </button>
      </li>
      <li>
        <router-link class="tile" data-sfx="click" to="/stream">
          <Icon icon="fa6-brands:twitch" class="tile-icon icon-social" />
          <span class="tile-label">Streamer Mode</span>
          <span class="tile-sub">Twitch &amp; YT chat</span>
        </router-link>
      </li>
      <li>
        <router-link class="tile" data-sfx="click" to="/user-gallery">
          <Icon icon="pixel:image-solid" class="tile-icon icon-pink" />
          <span class="tile-label">User Art Gallery</span>
          <span class="tile-sub">Player creations</span>
        </router-link>
      </li>
      <li>
        <router-link class="tile" data-sfx="click" to="/blog">
          <Icon icon="pixel:bullhorn" class="tile-icon icon-gold" />
          <span class="tile-label">Blog</span>
          <span class="tile-sub">Devlog &amp; updates</span>
        </router-link>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { useConfigStore } from "@/stores/config";
import { Icon } from "@iconify/vue";

const configStore = useConfigStore();

const openManual = () => {
  configStore.openManual();

  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
};
</script>

<style scoped>
.quick-links {
  display: flex;
  flex: 1;
  flex-direction: column;
  width: 100%;
  color: #fff;
}

.quick-links .title {
  margin: 0 0 2px;
  font-size: 1rem;
  text-align: left;
  text-transform: uppercase;
  text-shadow: none;
  letter-spacing: 0.08em;
}

.subtitle {
  margin: 0 0 12px;
  color: rgba(255, 255, 255, 0.58);
  font-size: 0.72rem;
  line-height: 1.2;
  text-align: left;
}

.grid {
  display: grid;
  flex: 1;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-auto-rows: 1fr;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.grid li {
  display: flex;
}

.tile {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  box-sizing: border-box;
  min-width: 0;
  min-height: 84px;
  margin: 0;
  padding: 10px 8px;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.05);
  box-shadow: none;
  color: inherit;
  font: inherit;
  font-size: 0.85rem;
  line-height: 1.2;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, transform 0.15s;
}

.tile:hover,
.tile:focus-visible {
  border-color: rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.1);
  transform: translateY(-1px);
}

.tile-icon {
  margin-bottom: 2px;
  font-size: 22px;
}

.tile-label {
  font-weight: 600;
}

.tile-sub {
  color: rgba(255, 255, 255, 0.62);
  font-size: 0.7rem;
  line-height: 1.15;
}

.icon-blue {
  color: var(--neon-blue, #38bdf8);
}

.icon-gold {
  color: var(--neon-yellow, #ffb020);
}

.icon-pink {
  color: var(--neon-pink, #ec4899);
}

.icon-social {
  color: var(--neon-social, #cc00ff);
}
</style>