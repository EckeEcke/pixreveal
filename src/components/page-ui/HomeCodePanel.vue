<template>
  <section class="code-panel" aria-label="Join with a room code">
    <div class="intro">
      <h2 class="title">Already got a code?</h2>
      <p class="sub-title" :class="{ 'is-error': !!error }" :role="error ? 'alert' : undefined">
        {{ error || "Enter your room code to join a party or online game." }}
      </p>
    </div>

    <div class="entry">
      <RoomIdInput
        v-model="code"
        :length="ROOM_ID_LENGTH"
        :error="!!error"
        @submit="submit"
      />

      <ButtonPrimary
        class="join-btn"
        :disabled="!canSubmit"
        data-sfx="click"
        @clicked="submit"
      >
        Join
      </ButtonPrimary>
    </div>
  </section>
</template>

<script setup>
import { computed, ref, watch } from "vue"
import { useRouter } from "vue-router"
import { ROOM_ID_LENGTH, parseModeFromRoomId } from "@/utils/crypto"
import RoomIdInput from "@/components/page-ui/RoomIdInput.vue"
import ButtonPrimary from "@/components/page-ui/ButtonPrimary.vue"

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
    error.value = "Code not recognized"
    return
  }

  router.push({ path: JOIN_PATHS[mode], query: { id } })
}
</script>

<style scoped>
.code-panel {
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

.entry {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  gap: 12px;
}

.entry :deep(.boxes) {
  grid-template-columns: repeat(var(--len), minmax(0, 44px));
  justify-content: start;
  gap: 8px;
}

.entry :deep(.box) {
  height: auto;
  aspect-ratio: 1 / 1;
  font-size: 20px;
}

.join-btn {
  height: 44px;
  min-width: 96px;
  padding: 0 24px;
  font-size: 14px;
}

.join-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  pointer-events: none;
}

@media (max-width: 459px) {
  .entry {
    flex-direction: column;
    align-items: stretch;
  }

  .join-btn {
    width: 100%;
    min-width: 0;
  }
}

@media (min-width: 576px) {
  .title {
    font-size: 26px;
  }
}
</style>