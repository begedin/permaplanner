import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

import { listGardenSpecies } from './calendarGardenPlants';
import { searchGardenSpecies } from './calendarSearch';
import { useGardenStore } from '@/garden/useGardenStore';

export const useCalendarSearchStore = defineStore('calendarSearch', () => {
  const garden = useGardenStore();
  const searchQuery = ref('');

  const speciesRows = computed(() => listGardenSpecies(garden.seasonGroups));

  const filteredSpeciesRows = computed(() =>
    searchGardenSpecies(speciesRows.value, searchQuery.value),
  );

  const hasSearchQuery = computed(() => searchQuery.value.trim().length > 0);

  return { searchQuery, speciesRows, filteredSpeciesRows, hasSearchQuery };
});
