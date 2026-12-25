<template>
  <PlayPageLayout eyebrow="JOIN A GAME" title="Online Multiplayer">
    <JoinRoomPanel mode="online" create-link="/play-online" />

    <template #aside>
      <OnlineModeInfo class="online-info" />
    </template>
  </PlayPageLayout>
</template>

<script setup>
import PlayPageLayout from "@/components/page-ui/PlayPageLayout.vue"
import JoinRoomPanel from "@/components/page-ui/JoinRoomPanel.vue"
import OnlineModeInfo from "@/components/page-ui/OnlineModeInfo.vue"
</script>