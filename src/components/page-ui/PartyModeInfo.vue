<template>
  <ul class="mode-info-list">
    <li class="item">
      <Icon icon="streamline-pixel:video-movies-vintage-tv-1" class="icon" aria-hidden="true" />
      <div>
        <h2 class="name">host on a big screen</h2>
        <p class="desc">TV or laptop — this screen shows the drawing and controls the game.</p>
      </div>
    </li>
    <li class="item">
      <Icon icon="streamline-pixel:interface-essential-touch-id-smartphone" class="icon" aria-hidden="true" />
      <div>
        <h2 class="name">join via phone</h2>
        <p class="desc">Everyone plays from their phone — including you, if you want to join in as host.</p>
      </div>
    </li>
    <li class="item">
      <Icon icon="streamline-pixel:internet-network-www" class="icon" aria-hidden="true" />
      <div>
        <h2 class="name">local or online</h2>
        <p class="desc">Not in the same room? Screen-share your host screen (Zoom, Discord, etc.) so everyone can see the drawing too.</p>
      </div>
    </li>
    <li class="item">
      <Icon icon="streamline-pixel:technology-robot-ai" class="icon" aria-hidden="true" />
      <div>
        <h2 class="name">play with bots</h2>
        <p class="desc">Add bots in the lobby to play solo or fill empty spots in your group.</p>
      </div>
    </li>
    <li class="item">
      <Icon icon="streamline-pixel:interface-essential-flash" class="icon" aria-hidden="true" />
      <div>
        <h2 class="name">Use Powerups</h2>
        <p class="desc">Receive powerups to mix up the answers, turn the drawing upside down and more.</p>
      </div>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
</script>

<style scoped>
.mode-info-list {
  list-style: none;
  padding: 0;
  margin: 0 0 28px;
  display: grid;
  gap: 4px;
}

.item {
  display: grid;
  grid-template-columns: 24px 1fr;
  gap: 14px;
  align-items: start;
  padding: 8px 4px;
  box-sizing: border-box;
  text-align: left;
}

.icon {
  font-size: 24px;
  min-width: 24px;
  color: var(--primary);
}

.name {
  margin: 0;
  font-weight: 900;
  font-size: 13px;
  line-height: 1.3;
  letter-spacing: 0.5px;
  color: rgba(255, 255, 255, 0.9);
  text-shadow: none;
  text-transform: uppercase;
}

.desc {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.4;
  color: rgba(255, 255, 255, 0.65);
  text-shadow: none;
  text-transform: none;
}

@media (max-width: 575px) {
  .item {
    grid-template-columns: 22px 1fr;
    padding: 8px 2px;
  }
  .icon {
    font-size: 22px;
    min-width: 22px;
  }
  .name {
    font-size: 12px;
  }
  .desc {
    font-size: 11px;
  }
}
</style>