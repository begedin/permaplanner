<script lang="ts" setup>
  import { computed } from 'vue';
  import {
    formatSpeciesCounts,
    type GardenSpeciesSidebarRow,
  } from './calendarGardenPlants';
  import HighlightText from '@/ui/HighlightText.vue';
  import PlantIcon from '@/plants/PlantIcon.vue';
  import PlantPhenologyCalendar from './PlantPhenologyCalendar.vue';
  import { plantSpeciesDisplayLabel } from '@/catalog/resolvePlant';

  const props = defineProps<{
    row: GardenSpeciesSidebarRow;
    searchQuery: string;
    fillCell?: boolean;
    selected: boolean;
  }>();

  const emit = defineEmits<{
    select: [speciesId: string];
  }>();

  const speciesLabel = computed(() =>
    plantSpeciesDisplayLabel(props.row.name, props.row.nameLatin),
  );
</script>

<template>
  <button
    type="button"
    class="paper-card paper-card-interactive flex flex-col gap-2 p-3 text-left w-full min-w-0"
    :class="{
      'h-full': fillCell,
      'paper-card-selected': selected,
    }"
    :aria-current="selected ? 'true' : undefined"
    :aria-label="`${speciesLabel}, ${formatSpeciesCounts(row.cultivarCount, row.plantCount)}`"
    @click="emit('select', row.speciesId)"
  >
    <div class="flex flex-row items-center gap-2 min-w-0">
      <PlantIcon
        class="size-8 shrink-0"
        :plant="row"
      />
      <div class="min-w-0 flex-1">
        <span class="block truncate text-sm font-medium text-ink-800">
          <HighlightText
            :text="speciesLabel"
            :query="searchQuery"
          />
        </span>
        <span class="block text-[11px] text-ink-500">
          {{ formatSpeciesCounts(row.cultivarCount, row.plantCount) }}
        </span>
      </div>
    </div>
    <PlantPhenologyCalendar
      compact
      :season-groups="row.seasonGroups"
      :calendar-aria-label="`${speciesLabel} harvest and bloom by month`"
    />
  </button>
</template>
