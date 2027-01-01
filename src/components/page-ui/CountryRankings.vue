<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  formatStars,
  getCountryName,
  getFlagUrl,
  sortCountries,
  useCountryStars
} from '@/composables/useCountryStars'

const LIMIT = 5

const { countries, isLoading, hasError, loadCountries } = useCountryStars()

const topCountries = computed(() =>
  sortCountries(countries.value, 'sum').slice(0, LIMIT)
)
</script>

<template>
  <section class="country-stars" aria-labelledby="country-stars-title">
    <header class="header">
      <div class="header-text">
        <h2 id="country-stars-title" class="title">Top Countries</h2>
        <p class="subtitle">All-time stars earned</p>
      </div>
      <RouterLink to="/country-rankings" class="view-all" data-sfx="click">
        View all ›
      </RouterLink>
    </header>

    <ol v-if="isLoading" class="list" aria-busy="true">
      <li v-for="i in LIMIT" :key="i" class="row skeleton" />
    </ol>

    <div v-else-if="hasError" class="state">
      <span>Couldn't load the ranking.</span>
      <button type="button" class="retry" @click="loadCountries">Try again</button>
    </div>

    <p v-else-if="!topCountries.length" class="state">
      No stars yet. Play a round and put your country on the board!
    </p>

    <ol v-else class="list">
      <li
        v-for="(entry, index) in topCountries"
        :key="entry.country"
        class="row"
        :class="`rank-${index + 1}`"
      >
        <span class="position">{{ index + 1 }}</span>
        <img
          class="flag"
          :src="getFlagUrl(entry.country)"
          alt=""
          width="28"
          height="20"
          loading="lazy"
        />
        <span class="name">{{ getCountryName(entry.country) }}</span>
        <span class="stars">
          <svg class="star" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2l-6.1 3.4 1.4-6.8L2.2 9.1l6.9-.8z"
            />
          </svg>
          {{ formatStars(entry.sum) }}
          <span class="sr-only">stars</span>
        </span>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.country-stars {
  width: 100%;
  color: #fff;
}

.header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.header-text {
  min-width: 0;
}

.country-stars .title {
  margin: 0 0 2px;
  font-size: 1rem;
  text-align: left;
  text-transform: uppercase;
  text-shadow: none;
  letter-spacing: 0.08em;
}

.subtitle {
  margin: 0;
  color: rgba(255, 255, 255, 0.58);
  font-size: 0.72rem;
  line-height: 1.2;
  text-align: left;
}

.view-all {
  flex-shrink: 0;
  padding-top: 2px;
  color: rgba(255, 255, 255, 0.65);
  font-size: 0.85rem;
  font-weight: 700;
  text-decoration: none;
}

.view-all:hover,
.view-all:focus-visible {
  color: #fff;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.row {
  display: grid;
  grid-template-columns: 24px 28px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  height: 44px;
  box-sizing: border-box;
  padding: 0 12px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.05);
}

.position {
  font-weight: 700;
  text-align: center;
  opacity: 0.6;
}

.rank-1 .position {
  color: #ffd54a;
  opacity: 1;
}

.rank-2 .position {
  color: #d5dbe3;
  opacity: 1;
}

.rank-3 .position {
  color: #e39a5b;
  opacity: 1;
}

.flag {
  width: 28px;
  height: 20px;
  object-fit: cover;
  border-radius: 3px;
}

.name {
  overflow: hidden;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.stars {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.star {
  width: 16px;
  height: 16px;
  fill: #ffd54a;
}

.skeleton {
  animation: pulse 1.2s ease-in-out infinite;
}

.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 244px;
  margin: 0;
  text-align: center;
  opacity: 0.8;
}

.retry {
  padding: 8px 14px;
  border: 1px solid currentColor;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@keyframes pulse {
  50% {
    opacity: 0.4;
  }
}
</style>