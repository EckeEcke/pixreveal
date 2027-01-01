<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  onMounted,
  onUnmounted,
  ref
} from 'vue'
import { RouterLink } from 'vue-router'
import ContentPage from '@/components/page-layout/ContentPage.vue'
import {
  formatStars,
  getCountryName,
  getFlagUrl,
  sortCountries,
  useCountryStars,
  type CountryMetric
} from '@/composables/useCountryStars'

// Karte wird nur auf Desktop nachgeladen
const CountryStarsMap = defineAsyncComponent(
  () => import('@/components/page-ui/CountryStarsMap.vue')
)

const metrics: { key: CountryMetric; label: string }[] = [
  { key: 'sum', label: 'Total' },
  { key: 'avg', label: 'Average' }
]

const { countries, isLoading, hasError, loadCountries } = useCountryStars()

const sortBy = ref<CountryMetric>('sum')

const ranking = computed(() => sortCountries(countries.value, sortBy.value))

const showMap = ref(false)
let desktopQuery: MediaQueryList | undefined

const updateShowMap = () => {
  showMap.value = desktopQuery?.matches ?? false
}

onMounted(() => {
  desktopQuery = window.matchMedia('(min-width: 900px)')
  desktopQuery.addEventListener('change', updateShowMap)
  updateShowMap()
})

onUnmounted(() => {
  desktopQuery?.removeEventListener('change', updateShowMap)
})
</script>

<template>
  <ContentPage>
    <main class="rankings-layout">
      <header class="page-header">
        <p class="eyebrow">WORLDWIDE</p>
        <h1 class="heading">Country <span>Rankings</span></h1>
        <p class="intro">
          See which countries collect the most stars.
          <RouterLink to="/singleplayer" class="play-link">Play a round</RouterLink>
          and help yours climb.
        </p>
      </header>

      <section class="board" aria-label="All countries">
        <div class="switch" role="group" aria-label="Rank by">
          <button
            v-for="metric in metrics"
            :key="metric.key"
            type="button"
            class="switch-button"
            :class="{ active: sortBy === metric.key }"
            :aria-pressed="sortBy === metric.key"
            data-sfx="click"
            @click="sortBy = metric.key"
          >
            {{ metric.label }}
          </button>
        </div>

        <div v-if="isLoading" class="list" aria-busy="true">
          <div v-for="i in 10" :key="i" class="row skeleton" />
        </div>

        <div v-else-if="hasError" class="state">
          <span>Couldn't load the ranking.</span>
          <button type="button" class="retry" @click="loadCountries">
            Try again
          </button>
        </div>

        <p v-else-if="!ranking.length" class="state">
          No stars yet.
          <RouterLink to="/singleplayer" class="play-link">Play a round</RouterLink>
          and put your country on the board!
        </p>

        <template v-else>
          <CountryStarsMap v-if="showMap" :ranking="ranking" :metric="sortBy" />

          <div class="table-head">
            <span>#</span>
            <span class="head-country">Country</span>
            <button
              v-for="metric in metrics"
              :key="metric.key"
              type="button"
              class="sort-button"
              :class="{ active: sortBy === metric.key }"
              :aria-pressed="sortBy === metric.key"
              data-sfx="click"
              @click="sortBy = metric.key"
            >
              {{ metric.label }}
              <span class="sort-arrow" aria-hidden="true">▼</span>
            </button>
          </div>

          <ol class="list">
            <li
              v-for="(entry, index) in ranking"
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
              <span
                v-for="metric in metrics"
                :key="metric.key"
                class="stars"
                :class="{ active: sortBy === metric.key }"
              >
                <svg class="star" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2l-6.1 3.4 1.4-6.8L2.2 9.1l6.9-.8z"
                  />
                </svg>
                <span class="sr-only">{{ metric.label }}:</span>
                {{ formatStars(entry[metric.key]) }}
              </span>
            </li>
          </ol>
        </template>
      </section>
    </main>
  </ContentPage>
</template>

<style scoped>
.rankings-layout {
  width: 100%;
  max-width: 800px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 24px;
  text-align: left;
}

.eyebrow {
  margin: 0 0 6px;
  color: var(--primary);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.12em;
  line-height: 1.5;
  text-transform: uppercase;
}

.heading {
  margin: 0;
  color: #fff;
  font-family: var(--font-display), sans-serif;
  font-size: clamp(30px, 4vw, 46px);
  font-weight: 900;
  line-height: 1.12;
  letter-spacing: -0.035em;
  text-align: left;
  text-transform: none;
  text-shadow: none;
}

.heading > span {
  color: var(--primary);
}

.intro {
  margin: 12px 0 0;
  color: rgba(255, 255, 255, 0.76);
  font-size: 16px;
  line-height: 1.6;
}

.board {
  color: #fff;
}

.play-link {
  color: var(--primary);
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.play-link:hover {
  color: #fff;
}

.switch {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  margin-bottom: 12px;
  padding: 4px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.05);
}

.switch-button,
.sort-button,
.retry {
  margin: 0;
  border: none;
  background: transparent;
  box-shadow: none;
  color: inherit;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.switch-button {
  min-height: 40px;
  border-radius: 6px;
}

.switch-button.active {
  background: var(--primary);
}

.table-head {
  display: none;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.row,
.table-head {
  grid-template-columns: 28px 28px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  box-sizing: border-box;
  padding: 0 12px;
}

.row {
  display: grid;
  height: 44px;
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
  display: none;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.stars.active {
  display: flex;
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
  gap: 10px;
  margin: 0;
  padding: 40px 0;
  text-align: center;
}

.retry {
  padding: 8px 14px;
  border: 1px solid currentColor;
  border-radius: 8px;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (min-width: 600px) {
  .switch {
    display: none;
  }

  .row,
  .table-head {
    grid-template-columns: 28px 28px minmax(0, 1fr) 110px 110px;
  }

  .table-head {
    display: grid;
    margin-bottom: 8px;
    font-size: 0.8rem;
    font-weight: 700;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.65);
  }

  .head-country {
    grid-column: 2 / 4;
    text-align: left;
  }

  .sort-button {
    padding: 4px 0;
    text-align: right;
    text-transform: uppercase;
  }

  .sort-button.active {
    color: #fff;
  }

  .sort-arrow {
    visibility: hidden;
  }

  .sort-button.active .sort-arrow {
    visibility: visible;
  }

  .stars {
    display: flex;
    opacity: 0.55;
  }

  .stars.active {
    opacity: 1;
  }
}

@keyframes pulse {
  50% {
    opacity: 0.4;
  }
}
</style>