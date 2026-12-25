<template>
  <section class="code-panel" aria-label="Join with a room code">
    <div class="intro">
      <h2 class="title">Join with a code</h2>
      <p class="sub-title" :class="{ 'is-error': !!error }" :role="error ? 'alert' : undefined">
        {{ error || "Got a room code from a friend? Enter it here." }}
      </p>
    </div>

    <div class="entry">
      <RoomIdInput
        v-model="code"
        :length="ROOM_ID_LENGTH"
        :error="!!error"
        @submit="submit"
      />

      <ButtonSecondary
        class="join-btn"
        :disabled="!canSubmit"
        data-sfx="click"
        @clicked="submit"
      >
        Join
      </ButtonSecondary>
    </div>
  </section>
</template>

<script setup>
import { computed, ref, watch } from "vue"
import { useRouter } from "vue-router"
import { ROOM_ID_LENGTH, parseModeFromRoomId } from "@/utils/crypto"
import RoomIdInput from "@/components/page-ui/RoomIdInput.vue"
import ButtonSecondary from "@/components/page-ui/ButtonSecondary.vue"

const router = useRouter()

const code = ref("")
const error = ref("")

const JOIN_PATHS = {
  party: "/play-party/join",
  online: "/play-online/join",
}

const canSubmit = computed(() => code.value.length === ROOM_ID_LENGTH)

watch(code, () => {
  error.value = ""
})

const submit = () => {
  if (!canSubmit.value) return

  const id = code.value.toUpperCase().trim()
  const mode = parseModeFromRoomId(id)

  if (!mode) {
    error.value = "Invalid code. Check it and try again."
    return
  }

  router.push({ path: JOIN_PATHS[mode], query: { id } })
}
</script>

<style scoped>
/* Das Panel ist selbst ein Container: Eingabereihe und Button richten sich nach seiner Breite */
.code-panel {
  container: code-panel / inline-size;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 12px;
  text-align: left;
}

.intro {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 16px;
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

.sub-title.is-error {
  color: var(--neon-pink);
}

/* Basis (schmal): Boxen verteilen sich über die Breite und bleiben quadratisch, Button darunter */
.entry {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 12px;
}

.entry :deep(.boxes) {
  grid-template-columns: repeat(var(--len), minmax(0, 1fr));
  justify-content: start;
  gap: 8px;
}

.entry :deep(.box) {
  height: auto;
  aspect-ratio: 1 / 1;
  font-size: 20px;
}

.join-btn {
  width: 100%;
  min-width: 0;
  height: 44px;
  padding: 0 24px;
  font-size: 14px;
}

/* Panel ab 360px: Boxen fix 44px und Button daneben in einer Reihe */
@container code-panel (min-width: 360px) {
  .entry {
    flex-direction: row;
    align-items: flex-start;
  }

  .entry :deep(.boxes) {
    grid-template-columns: repeat(var(--len), minmax(0, 44px));
  }

  .join-btn {
    width: auto;
    min-width: 96px;
  }
}

/* Titelgröße schaltet mit der Hero-Kachel um (Container "hero" aus HomeHero.vue) */
@container hero (min-width: 576px) {
  .title {
    font-size: 26px;
  }
}
</style>