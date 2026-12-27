<script lang="ts" setup>
  import PlantPhenologyCalendar from '@/calendar/PlantPhenologyCalendar.vue';
  import { useGardenStore } from '@/garden/useGardenStore';

  const garden = useGardenStore();
</script>

<template>
  <footer
    class="shrink-0 border-t border-parchment-300 paper-surface px-2 py-1.5 text-ink-600 shadow-parchment"
    aria-label="Garden overview"
  >
    <PlantPhenologyCalendar
      class="max-w-3xl mx-auto"
      :season-groups="garden.seasonGroups"
      calendar-aria-label="All plants: harvest and bloom by month"
    />
  </footer>
</template>
