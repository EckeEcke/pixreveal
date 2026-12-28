<template>
  <section class="code-panel" aria-label="Join with a room code">
    <div class="panel-inner">
      <p class="label" :class="{ 'is-error': !!error }" :role="error ? 'alert' : undefined">
        {{ error || "Got a room code?" }}
      </p>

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
.code-panel {
  container: code-panel / inline-size;
  width: 100%;
}

.panel-inner {
  display: flex;
  flex-direction: column;
  align-items: inherit;
  gap: 10px;
}

.label {
  margin: 0;
  font-family: var(--font-display);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.35;
  color: rgba(255, 255, 255, 0.75);
}

.label.is-error {
  color: #ff6b8b;
}

/* immer eine Zeile: Eingabefelder + Join, bündig mit dem Play-Button */
.entry {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  max-width: 400px;
  margin: 0 auto;
}

.entry > :first-child {
  flex: 1 1 0;
  min-width: 0;
}

.entry :deep(.boxes) {
  grid-template-columns: repeat(var(--len), minmax(0, 1fr));
  gap: 6px;
}

.entry :deep(.box) {
  height: auto;
  aspect-ratio: 1 / 1;
  font-size: 20px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 8px;
  color: #fff;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.entry :deep(.box:focus-visible) {
  outline: none;
  background: rgba(255, 255, 255, 0.07);
  border-color: color-mix(in srgb, var(--primary) 75%, #fff);
}

.join-btn {
  flex: 0 0 auto;
  width: auto;
  min-width: 72px;
  height: 44px;
  padding: 0 16px;
  font-size: 14px;
}

/* Leiste auf Tablet und Desktop: Label und Eingabe nebeneinander */
@container code-panel (min-width: 600px) {
  .panel-inner {
    flex-direction: row;
    justify-content: center;
    align-items: center;
    gap: 20px;
  }

  .label {
    font-size: 16px;
  }

  .entry {
    width: auto;
    margin: 0;
  }

  .entry > :first-child {
    flex: 0 0 244px;
  }

  .entry :deep(.boxes) {
    grid-template-columns: repeat(var(--len), minmax(0, 44px));
  }
}
</style>