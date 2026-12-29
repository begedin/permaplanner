import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { useCalendarSearchStore } from './useCalendarSearchStore';
import { routeNames, routeParam } from '@/router';

export const useCalendarSelection = () => {
  const route = useRoute();
  const router = useRouter();
  const calendar = useCalendarSearchStore();

  const rawSpeciesId = computed(() => routeParam(route.params, 'speciesId'));

  const selectedSpeciesRow = computed(() => {
    const id = rawSpeciesId.value;
    return id ? calendar.speciesRows.find((row) => row.speciesId === id) : undefined;
  });
  const selectedSpeciesId = computed(() => selectedSpeciesRow.value?.speciesId);
  const selectedSpeciesName = computed(() => selectedSpeciesRow.value?.name);

  const selectSpecies = async (speciesId: string) => {
    if (
      rawSpeciesId.value === speciesId ||
      !calendar.speciesRows.some((row) => row.speciesId === speciesId)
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
    selectedSpeciesRow,
    selectedSpeciesId,
    selectedSpeciesName,
    selectSpecies,
    clearSelection,
    calendarTabTo,
  };
};
