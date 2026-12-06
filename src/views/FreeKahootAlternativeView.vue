<template>
  <SeoLandingView :page="kahootLanding" />
</template>

<script setup lang="ts">
import SeoLandingView from "@/components/page-layout/SeoLandingView.vue";
import { kahootLanding } from "@/data/seoLandingPages";
</script>
