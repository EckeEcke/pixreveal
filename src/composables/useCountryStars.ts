import { onMounted, ref } from 'vue'

export interface CountryStat {
  country: string
  sum: number
  count: number
  avg: number
}

export type CountryMetric = 'sum' | 'avg'

interface CountryStarsResponse {
  version: string
  countries: CountryStat[]
}

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' })

export const getCountryName = (code: string) => regionNames.of(code) ?? code

export const getFlagUrl = (code: string) =>
  `https://flagcdn.com/${code.toLowerCase()}.svg`

export const formatStars = (value: number) =>
  value.toLocaleString('en-US', { maximumFractionDigits: 1 })

export const sortCountries = (list: CountryStat[], metric: CountryMetric) => {
  const other: CountryMetric = metric === 'sum' ? 'avg' : 'sum'

  return [...list].sort(
    (a, b) =>
      b[metric] - a[metric] ||
      b[other] - a[other] ||
      getCountryName(a.country).localeCompare(getCountryName(b.country))
  )
}

export function useCountryStars() {
  const countries = ref<CountryStat[]>([])
  const isLoading = ref(true)
  const hasError = ref(false)

  const loadCountries = async () => {
    isLoading.value = true
    hasError.value = false

    try {
      const response = await fetch('/api/country-stars')
      if (!response.ok) throw new Error(`HTTP ${response.status}`)

      const data: CountryStarsResponse = await response.json()
      countries.value = (data.countries ?? []).filter((entry) =>
        /^[A-Z]{2}$/.test(entry.country)
      )
    } catch (error) {
      console.error('Failed to load country stars', error)
      hasError.value = true
    } finally {
      isLoading.value = false
    }
  }

  onMounted(loadCountries)

  return { countries, isLoading, hasError, loadCountries }
}