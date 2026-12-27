import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { findPlacedSpecies } from './calendarGardenPlants';
import { routeNames, routeParam } from '@/router';
import { useGardenStore } from '@/garden/useGardenStore';

export const useCalendarSelection = () => {
  const route = useRoute();
  const router = useRouter();
  const garden = useGardenStore();

  const rawSpeciesId = computed(() => routeParam(route.params, 'speciesId'));

  const selectedSpecies = computed(() => {
    const id = rawSpeciesId.value;
    return id ? findPlacedSpecies(garden.seasonGroups, id) : undefined;
  });
  const selectedSpeciesId = computed(() => selectedSpecies.value?.speciesId);
  const selectedSpeciesName = computed(() => selectedSpecies.value?.name);

  const selectSpecies = async (speciesId: string) => {
    if (
      rawSpeciesId.value === speciesId ||
      !findPlacedSpecies(garden.seasonGroups, speciesId)
    ) {
      return;
    }
    await router.push({ name: routeNames.calendarDetail, params: { speciesId } });
  };

  const clearSelection = async () => {
    if (rawSpeciesId.value) {
      await router.replace({ name: routeNames.calendar, query: { view: 'plants' } });
    }
  };

  const calendarTabTo = computed(() => {
    const id = selectedSpeciesId.value;
    if (id) {
      return { name: routeNames.calendarDetail, params: { speciesId: id } };
    }
    return { name: routeNames.calendar };
  });

  return {
    selectedSpeciesId,
    selectedSpeciesName,
    selectSpecies,
    clearSelection,
    calendarTabTo,
  };
};
