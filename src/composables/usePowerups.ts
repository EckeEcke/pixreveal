import { ref, computed } from "vue"
import { workerClearTimeout, workerSetTimeout } from "@/services/workerTimers"
import { useSoundStore } from "@/stores/sound"

// ─── Types ────────────────────────────────────────────────────────────────────

export interface UsePowerupsOptions {
  getPlayerId: () => string
  getIsHost: () => boolean
  getChannel: () => any
  getCurrentRoundIndex: () => number
  getOnlineGameRunning: () => boolean
  onBroadcastPartyState: (reason: string) => void
  onIncrementPowerupsUsed: (playerId: string) => void
}

export const POWERUP_TYPES = [
  "darken",
  "freeze",
  "xlz",
  "devil",
  "rotate",
  "fart",
  "angel",
  "wheel",
] as const
export type PowerupType = (typeof POWERUP_TYPES)[number]

// ─── Composable ───────────────────────────────────────────────────────────────

export function usePowerups({
  getPlayerId,
  getIsHost,
  getChannel,
  getOnlineGameRunning,
  onBroadcastPartyState,
  onIncrementPowerupsUsed,
}: UsePowerupsOptions) {

  const soundStore = useSoundStore()
  const angelPendingByPlayerId = ref<Record<string, boolean>>({})
  const wheelPendingByPlayerId = ref<Record<string, boolean>>({})
  const angelActiveForPlayerId = ref<string | null>(null)
  const wheelActiveForPlayerId = ref<string | null>(null)

  const setPending = (
    pending: typeof angelPendingByPlayerId,
    playerId: string,
  ) => {
    pending.value = { ...pending.value, [playerId]: true }
  }

  const consumePending = (
    pending: typeof angelPendingByPlayerId,
    playerId: string,
  ) => {
    const next = { ...pending.value }
    delete next[playerId]
    pending.value = next
  }

  const triggerAngel = () => {
    const channel = getChannel()
    if (!channel) return
    if (!getIsHost()) {
      channel.trigger("client-party-angel-request", {
        playerId: getPlayerId(),
        ts: Date.now(),
      })
      return
    }
    setPending(angelPendingByPlayerId, String(getPlayerId() || "host"))
    onBroadcastPartyState("angel")
  }

  const handleAngelRequest = (data?: { playerId?: string }) => {
    if (!getIsHost()) return
    const playerId = data?.playerId
    if (!playerId || !getOnlineGameRunning()) return
    setPending(angelPendingByPlayerId, playerId)
    onIncrementPowerupsUsed(playerId)
    getChannel()?.trigger("client-party-angel", { playerId })
    onBroadcastPartyState("angel")
  }

  const triggerWheel = () => {
    const channel = getChannel()
    if (!channel) return
    if (!getIsHost()) {
      channel.trigger("client-party-wheel-request", {
        playerId: getPlayerId(),
        ts: Date.now(),
      })
      return
    }
    setPending(wheelPendingByPlayerId, String(getPlayerId() || "host"))
    onBroadcastPartyState("wheel")
  }

  const handleWheelRequest = (data?: { playerId?: string }) => {
    if (!getIsHost()) return
    const playerId = data?.playerId
    if (!playerId || !getOnlineGameRunning()) return
    setPending(wheelPendingByPlayerId, playerId)
    onIncrementPowerupsUsed(playerId)
    getChannel()?.trigger("client-party-wheel", { playerId })
    onBroadcastPartyState("wheel")
  }

  const consumeAngelPending = (playerId: string) => {
    if (!angelPendingByPlayerId.value[playerId]) return false
    consumePending(angelPendingByPlayerId, playerId)
    angelActiveForPlayerId.value = playerId
    return true
  }

  const consumeWheelPending = (playerId: string) => {
    if (!wheelPendingByPlayerId.value[playerId]) return false
    consumePending(wheelPendingByPlayerId, playerId)
    wheelActiveForPlayerId.value = playerId
    return true
  }

  const clearAngel = () => {
    angelPendingByPlayerId.value = {}
    angelActiveForPlayerId.value = null
  }

  const clearWheel = () => {
    wheelPendingByPlayerId.value = {}
    wheelActiveForPlayerId.value = null
  }
  // ── Darken ──────────────────────────────────────────────────────────────

  const isDarken = ref(false)
  const darkenUntilAt = ref<number | null>(null)
  const darkenByPlayerId = ref<string | null>(null)
  const darkenUsedBy = ref<Record<string, boolean>>({})
  let darkenTimeoutId: number | null = null

  const darkenUsedByMe = computed(() => {
    const me = getPlayerId()
    return me ? Boolean(darkenUsedBy.value[me]) : false
  })

  const clearDarkenTimeout = () => {
    if (!darkenTimeoutId) return
    workerClearTimeout(darkenTimeoutId)
    darkenTimeoutId = null
  }

  const setDarkenUntil = (untilAt: number, byPlayerId: string | null) => {
    const normalizedUntilAt = Math.max(Date.now(), untilAt)
    isDarken.value = true
    darkenUntilAt.value = normalizedUntilAt
    darkenByPlayerId.value = byPlayerId

    clearDarkenTimeout()
    const delay = Math.max(0, normalizedUntilAt - Date.now())
    darkenTimeoutId = workerSetTimeout(() => {
      darkenTimeoutId = null
      if (darkenUntilAt.value !== normalizedUntilAt) return
      isDarken.value = false
      darkenUntilAt.value = null
      darkenByPlayerId.value = null
    }, delay)
  }

  const clearDarken = () => {
    clearDarkenTimeout()
    isDarken.value = false
    darkenUntilAt.value = null
    darkenByPlayerId.value = null
  }

  const triggerDarken = () => {
    const channel = getChannel()
    if (!channel) return
    if (isDarken.value) return

    if (!getIsHost()) {
      channel.trigger("client-party-lightsout-request", {
        playerId: getPlayerId(),
        ts: Date.now(),
      })
      return
    }

    const hostId = String(getPlayerId() || "host")
    darkenUsedBy.value = { ...darkenUsedBy.value, [hostId]: true }
    const untilAt = Date.now() + 4000
    setDarkenUntil(untilAt, hostId)
    channel.trigger("client-party-lightsout", { untilAt, byPlayerId: hostId })
    onBroadcastPartyState("lightsout")
  }

  const handleDarkenRequest = (data?: { playerId?: string }) => {
    if (!getIsHost()) return
    const playerId = data?.playerId
    if (!playerId) return
    if (!getOnlineGameRunning()) return
    if (isDarken.value) return

    darkenUsedBy.value = { ...darkenUsedBy.value, [playerId]: true }
    onIncrementPowerupsUsed(playerId)
    const untilAt = Date.now() + 4000
    setDarkenUntil(untilAt, playerId)
    getChannel()?.trigger("client-party-lightsout", {
      untilAt,
      byPlayerId: playerId,
    })
    onBroadcastPartyState("lightsout")
  }

  // ── XLZ / Scramble ──────────────────────────────────────────────────────────

  const xlzCharges = ref(0)
  const xlzByPlayerId = ref<string | null>(null)
  const xlzUsedBy = ref<Record<string, boolean>>({})

  const xlzUsedByMe = computed(() => {
    const me = getPlayerId()
    return me ? Boolean(xlzUsedBy.value[me]) : false
  })

  const isXlzActive = computed(() => xlzCharges.value > 0)

  const clearXlz = () => {
    xlzCharges.value = 0
    xlzByPlayerId.value = null
  }

  const triggerXlz = () => {
    const channel = getChannel()
    if (!channel) return

    if (!getIsHost()) {
      channel.trigger("client-party-xlz-request", {
        playerId: getPlayerId(),
        ts: Date.now(),
      })
      return
    }

    const hostId = String(getPlayerId() || "host")
    xlzCharges.value += 1
    xlzByPlayerId.value = hostId
    channel.trigger("client-party-xlz", {
      byPlayerId: hostId,
      charges: xlzCharges.value,
    })
    onBroadcastPartyState("xlz")
  }

  const handleXlzRequest = (data?: { playerId?: string }) => {
    if (!getIsHost()) return
    const playerId = data?.playerId
    if (!playerId) return
    if (!getOnlineGameRunning()) return

    xlzUsedBy.value = { ...xlzUsedBy.value, [playerId]: true }
    onIncrementPowerupsUsed(playerId)
    xlzCharges.value += 1
    xlzByPlayerId.value = playerId
    getChannel()?.trigger("client-party-xlz", {
      byPlayerId: playerId,
      charges: xlzCharges.value,
    })
    onBroadcastPartyState("xlz")
  }

  const consumeXlzCharge = (): boolean => {
    if (xlzCharges.value <= 0) return false
    xlzCharges.value -= 1
    if (xlzCharges.value <= 0) {
      xlzCharges.value = 0
      xlzByPlayerId.value = null
    }
    return true
  }

  // ── Devil ────────────────────────────────────────────────────────────────────

  const devilCharges = ref(0)
  const devilByPlayerId = ref<string | null>(null)
  const devilUsedBy = ref<Record<string, boolean>>({})

  const devilUsedByMe = computed(() => {
    const me = getPlayerId()
    return me ? Boolean(devilUsedBy.value[me]) : false
  })

  const isDevilActive = computed(() => devilCharges.value > 0)

  const clearDevil = () => {
    devilCharges.value = 0
    devilByPlayerId.value = null
  }

  const triggerDevil = () => {
    const channel = getChannel()
    if (!channel) return

    if (!getIsHost()) {
      channel.trigger("client-party-devil-request", {
        playerId: getPlayerId(),
        ts: Date.now(),
      })
      return
    }

    const hostId = String(getPlayerId() || "host")
    devilCharges.value += 1
    devilByPlayerId.value = hostId
    channel.trigger("client-party-devil", {
      byPlayerId: hostId,
      charges: devilCharges.value,
    })
    onBroadcastPartyState("devil")
  }

  const handleDevilRequest = (data?: { playerId?: string }) => {
    if (!getIsHost()) return
    const playerId = data?.playerId
    if (!playerId) return
    if (!getOnlineGameRunning()) return

    devilUsedBy.value = { ...devilUsedBy.value, [playerId]: true }
    onIncrementPowerupsUsed(playerId)
    devilCharges.value += 1
    devilByPlayerId.value = playerId
    getChannel()?.trigger("client-party-devil", {
      byPlayerId: playerId,
      charges: devilCharges.value,
    })
    onBroadcastPartyState("devil")
  }

  const consumeDevilCharge = (): boolean => {
    if (devilCharges.value <= 0) return false
    devilCharges.value -= 1
    if (devilCharges.value <= 0) {
      devilCharges.value = 0
      devilByPlayerId.value = null
    }
    return true
  }

  // ── Freeze ───────────────────────────────────────────────────────────────────

  const freezeUntilAt = ref<number | null>(null)
  const freezeByPlayerId = ref<string | null>(null)
  const freezeUsedBy = ref<Record<string, boolean>>({})
  const isFrozen = ref(false)
  let freezeTimeoutId: number | null = null

  const freezeUsedByMe = computed(() => {
    const me = getPlayerId()
    return me ? Boolean(freezeUsedBy.value[me]) : false
  })

  const clearFreezeTimeout = () => {
    if (!freezeTimeoutId) return
    workerClearTimeout(freezeTimeoutId)
    freezeTimeoutId = null
  }

  const setFreezeUntil = (untilAt: number, byPlayerId: string | null) => {
    const normalizedUntilAt = Math.max(Date.now(), untilAt)
    freezeUntilAt.value = normalizedUntilAt
    freezeByPlayerId.value = byPlayerId ?? null

    const me = getPlayerId() || null
    isFrozen.value = Boolean(me && byPlayerId && me !== byPlayerId)

    clearFreezeTimeout()
    const delay = Math.max(0, normalizedUntilAt - Date.now())
    freezeTimeoutId = workerSetTimeout(() => {
      freezeTimeoutId = null
      if (freezeUntilAt.value !== normalizedUntilAt) return
      isFrozen.value = false
      freezeUntilAt.value = null
      freezeByPlayerId.value = null
    }, delay)
  }

  const clearFreeze = () => {
    clearFreezeTimeout()
    isFrozen.value = false
    freezeUntilAt.value = null
    freezeByPlayerId.value = null
  }

  const triggerFreeze = () => {
    const channel = getChannel()
    if (!channel) return

    if (!getIsHost()) {
      channel.trigger("client-party-freeze-request", {
        playerId: getPlayerId(),
        ts: Date.now(),
      })
      return
    }

    const hostId = String(getPlayerId() || "host")
    freezeUsedBy.value = { ...freezeUsedBy.value, [hostId]: true }
    const untilAt = Date.now() + 4000
    setFreezeUntil(untilAt, hostId)
    channel.trigger("client-party-freeze", { untilAt, byPlayerId: hostId })
    onBroadcastPartyState("freeze")
  }

  const handleFreezeRequest = (data?: { playerId?: string }) => {
    if (!getIsHost()) return
    const playerId = data?.playerId
    if (!playerId) return
    if (!getOnlineGameRunning()) return

    freezeUsedBy.value = { ...freezeUsedBy.value, [playerId]: true }
    onIncrementPowerupsUsed(playerId)
    const untilAt = Date.now() + 4000
    setFreezeUntil(untilAt, playerId)
    getChannel()?.trigger("client-party-freeze", {
      untilAt,
      byPlayerId: playerId,
    })
    onBroadcastPartyState("freeze")
  }

  // ── Rotate ──────────────────────────────────────────────────────────────

  const isRotate = ref(false)
  const rotateUntilAt = ref<number | null>(null)
  const rotateByPlayerId = ref<string | null>(null)
  const rotateUsedBy = ref<Record<string, boolean>>({})
  let rotateTimeoutId: number | null = null

  const rotateUsedByMe = computed(() => {
    const me = getPlayerId()
    return me ? Boolean(rotateUsedBy.value[me]) : false
  })

  const clearRotateTimeout = () => {
    if (!rotateTimeoutId) return
    workerClearTimeout(rotateTimeoutId)
    rotateTimeoutId = null
  }

  const setRotateUntil = (untilAt: number, byPlayerId: string | null) => {
    const normalizedUntilAt = Math.max(Date.now(), untilAt)
    isRotate.value = true
    rotateUntilAt.value = normalizedUntilAt
    rotateByPlayerId.value = byPlayerId

    clearRotateTimeout()
    const delay = Math.max(0, normalizedUntilAt - Date.now())
    rotateTimeoutId = workerSetTimeout(() => {
      rotateTimeoutId = null
      if (rotateUntilAt.value !== normalizedUntilAt) return
      isRotate.value = false
      rotateUntilAt.value = null
      rotateByPlayerId.value = null
    }, delay)
  }

  const clearRotate = () => {
    clearRotateTimeout()
    isRotate.value = false
    rotateUntilAt.value = null
    rotateByPlayerId.value = null
  }

  const triggerRotate = () => {
    const channel = getChannel()
    if (!channel) return
    if (isRotate.value) return

    if (!getIsHost()) {
      channel.trigger("client-party-upsidedown-request", {
        playerId: getPlayerId(),
        ts: Date.now(),
      })
      return
    }

    const hostId = String(getPlayerId() || "host")
    rotateUsedBy.value = { ...rotateUsedBy.value, [hostId]: true }
    const untilAt = Date.now() + 5000
    setRotateUntil(untilAt, hostId)
    channel.trigger("client-party-upsidedown", {
      untilAt,
      byPlayerId: hostId,
    })
    onBroadcastPartyState("upsidedown")
  }

  const handleRotateRequest = (data?: { playerId?: string }) => {
    if (!getIsHost()) return
    const playerId = data?.playerId
    if (!playerId) return
    if (!getOnlineGameRunning()) return
    if (isRotate.value) return

    rotateUsedBy.value = { ...rotateUsedBy.value, [playerId]: true }
    onIncrementPowerupsUsed(playerId)
    const untilAt = Date.now() + 5000
    setRotateUntil(untilAt, playerId)
    getChannel()?.trigger("client-party-upsidedown", {
      untilAt,
      byPlayerId: playerId,
    })
    onBroadcastPartyState("upsidedown")
  }

  // ── Fart ─────────────────────────────────────────────────────────────────────

  const fartCharges = ref(0)
  const fartByPlayerId = ref<string | null>(null)
  const fartUsedBy = ref<Record<string, boolean>>({})

  const fartUsedByMe = computed(() => {
    const me = getPlayerId()
    return me ? Boolean(fartUsedBy.value[me]) : false
  })

  const isFartActive = computed(() => fartCharges.value > 0)

  const clearFart = () => {
    fartCharges.value = 0
    fartByPlayerId.value = null
  }

  const triggerFart = () => {
    const channel = getChannel()
    console.log(channel, getIsHost())
    if (!channel) return

    if (!getIsHost()) {
      channel.trigger("client-party-fart-request", {
        playerId: getPlayerId(),
        ts: Date.now(),
      })
      return
    }

    const hostId = String(getPlayerId() || "host")
    fartCharges.value += 2
    fartByPlayerId.value = hostId
    channel.trigger("client-party-fart", {
      byPlayerId: hostId,
      pressesRemaining: fartCharges.value,
    })
    onBroadcastPartyState("fart")
  }

  const handleFartRequest = (data?: { playerId?: string }) => {
    console.log(getIsHost())
    if (!getIsHost()) return
    const playerId = data?.playerId
    if (!playerId) return
    if (!getOnlineGameRunning()) return

    fartUsedBy.value = { ...fartUsedBy.value, [playerId]: true }
    onIncrementPowerupsUsed(playerId)
    fartCharges.value += 2
    fartByPlayerId.value = playerId
    getChannel()?.trigger("client-party-fart", {
      byPlayerId: playerId,
      pressesRemaining: fartCharges.value,
    })
    onBroadcastPartyState("fart")
  }

  const consumeFartCharge = (buzzingPlayerId: string): boolean => {
    if (fartCharges.value <= 0) return false
    if (!fartByPlayerId.value) return false
    if (buzzingPlayerId === fartByPlayerId.value) return false

    fartCharges.value -= 1
    if (fartCharges.value <= 0) {
      fartCharges.value = 0
      fartByPlayerId.value = null
    }
    return true
  }

  // ── Inventory ────────────────────────────────────────────────────────────────

  const powerupInventory = ref<string[]>([])
  const processedAwardIds = ref<Set<string>>(new Set())

  const receivePowerupAward = (awardId: string, allowWheel = false) => {
    if (!awardId) return
    if (processedAwardIds.value.has(awardId)) return
    processedAwardIds.value.add(awardId)

    const available = POWERUP_TYPES.filter(
      (type) =>
        !powerupInventory.value.includes(type) &&
        (type !== "wheel" || allowWheel),
    )
    if (available.length === 0) return

    const picked = available[Math.floor(Math.random() * available.length)]
    if (picked) {
      const nextInventory = [...powerupInventory.value, picked]

      if (nextInventory.length > 3) {
        nextInventory.shift()
      }

      powerupInventory.value = nextInventory
      soundStore.playSound("reward")
    }
  }

  const removePowerupFromInventory = (type: string) => {
    const idx = powerupInventory.value.indexOf(type)
    if (idx === -1) return
    const next = [...powerupInventory.value]
    next.splice(idx, 1)
    powerupInventory.value = next
  }

  const resetInventory = () => {
    powerupInventory.value = []
    processedAwardIds.value = new Set()
  }

  // ── Reset ────────────────────────────────────────────────────────────────────

  const reset = () => {
    clearDarken()
    darkenUsedBy.value = {}

    clearXlz()
    xlzUsedBy.value = {}

    clearDevil()
    devilUsedBy.value = {}

    clearFreeze()
    freezeUsedBy.value = {}

    clearRotate()
    rotateUsedBy.value = {}

    clearFart()
    fartUsedBy.value = {}

    clearAngel()
    clearWheel()

    resetInventory()
  }

  return {
    // Darken
    isDarken,
    darkenUntilAt,
    darkenByPlayerId,
    darkenUsedBy,
    darkenUsedByMe,
    setDarkenUntil,
    clearDarken,
    triggerDarken,
    handleDarkenRequest,

    // XLZ
    xlzCharges,
    xlzByPlayerId,
    xlzUsedBy,
    xlzUsedByMe,
    isXlzActive,
    clearXlz,
    triggerXlz,
    handleXlzRequest,
    consumeXlzCharge,

    // Devil
    devilCharges,
    devilByPlayerId,
    devilUsedBy,
    devilUsedByMe,
    isDevilActive,
    clearDevil,
    triggerDevil,
    handleDevilRequest,
    consumeDevilCharge,

    // Angel
    angelPendingByPlayerId,
    angelActiveForPlayerId,
    triggerAngel,
    handleAngelRequest,
    consumeAngelPending,
    clearAngel,

    // Wheel
    wheelPendingByPlayerId,
    wheelActiveForPlayerId,
    triggerWheel,
    handleWheelRequest,
    consumeWheelPending,
    clearWheel,

    // Freeze
    isFrozen,
    freezeUntilAt,
    freezeByPlayerId,
    freezeUsedBy,
    freezeUsedByMe,
    setFreezeUntil,
    clearFreeze,
    triggerFreeze,
    handleFreezeRequest,

    // Rotate
    isRotate,
    rotateUntilAt,
    rotateByPlayerId,
    rotateUsedBy,
    rotateUsedByMe,
    setRotateUntil,
    clearRotate,
    triggerRotate,
    handleRotateRequest,

    // Fart
    fartCharges,
    fartByPlayerId,
    fartUsedBy,
    fartUsedByMe,
    isFartActive,
    clearFart,
    triggerFart,
    handleFartRequest,
    consumeFartCharge,

    // Inventory
    powerupInventory,
    receivePowerupAward,
    removePowerupFromInventory,

    reset,
  }
}
