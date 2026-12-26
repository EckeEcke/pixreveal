<template>
  <ul class="mode-info-list">
    <li class="item">
      <Icon icon="streamline-pixel:interface-essential-question-help-square" class="icon" aria-hidden="true" />
      <div>
        <h2 class="name">Guess what it is</h2>
        <p class="desc">The faster you answer, the more points you score. Score the most points to win!</p>
      </div>
    </li>
    <li class="item">
      <Icon icon="streamline-pixel:phone-scan-qr-code-1" class="icon" aria-hidden="true" />
      <div>
        <h2 class="name">quick join, no login needed</h2>
        <p class="desc">Enter the room ID, use a link, or scan a QR code. No account, no signup, ever.</p>
      </div>
    </li>
    <li class="item">
      <Icon icon="streamline-pixel:photography-photo-image" class="icon" aria-hidden="true" />
      <div>
        <h2 class="name">everyone plays the same drawings</h2>
        <p class="desc">All players see the same set of pictures. The faster you answer, the more points you score.</p>
      </div>
    </li>
    <li class="item">
      <Icon icon="streamline-pixel:business-product-check" class="icon" aria-hidden="true" />
      <div>
        <h2 class="name">three game modes</h2>
        <p class="desc">Classic reveals bit by bit, Gravity drops the pixels into place, Inspect uses a magnifier.</p>
      </div>
    </li>
    <li class="item">
      <Icon icon="streamline-pixel:photography-picture-polaroid" class="icon" aria-hidden="true" />
      <div>
        <h2 class="name">full gallery at the end</h2>
        <p class="desc">Review every drawing and see what everyone answered once the game wraps up.</p>
      </div>
    </li>
    <li class="item">
      <Icon icon="streamline-pixel:multiple-user" class="icon" aria-hidden="true" />
      <div>
        <h2 class="name">up to 10 players</h2>
        <p class="desc">Room for the whole squad, from a quick duel to a group of ten.</p>
      </div>
    </li>
    <li class="item">
      <Icon icon="streamline-pixel:coding-apps-websites-mobile" class="icon" aria-hidden="true" />
      <div>
        <h2 class="name">playable across devices</h2>
        <p class="desc">Play in your browser on PC, Mac, tablet, or phone.</p>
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