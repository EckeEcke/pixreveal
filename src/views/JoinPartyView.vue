<template>
  <PlayPageLayout eyebrow="JOIN A GAME" title="Party Multiplayer" scale>
    <JoinRoomPanel
      mode="party"
      :create-link="canHost ? '/play-party' : null"
    />

    <template #aside>
      <PartyModeInfo />
    </template>
  </PlayPageLayout>
</template>

<script setup>
import PlayPageLayout from "@/components/page-ui/PlayPageLayout.vue"
import JoinRoomPanel from "@/components/page-ui/JoinRoomPanel.vue"
import PartyModeInfo from "@/components/page-ui/PartyModeInfo.vue"
import { canHostParty } from "@/utils/partyHost"

// Auf kleinen Bildschirmen (Handy) kann man keine Party hosten: kein Create-Link
const canHost = canHostParty()
</script>