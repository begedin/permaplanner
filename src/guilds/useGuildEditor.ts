import { computed, ref, type Ref, type DeepReadonly } from 'vue';
import type { Guild, MulchLevel } from '@/garden/gardenTypes';
import { GROWTH_PHASES_FOR_SELECT } from '@/plants/guildPlantInstanceStatus';
import { useGardenStore } from '@/garden/useGardenStore';

export const useGuildEditor = (guildId: Ref<string>, guild: Ref<DeepReadonly<Guild>>) => {
  const garden = useGardenStore();
  const editingName = ref<string | null>(null);
  const expandedPlantGroupId = ref<string | null>(null);

  const displayedName = computed(() => editingName.value ?? guild.value.name);

  const setEditingName = (e: Event) => {
    editingName.value = (e.target as HTMLInputElement).value;
  };

  const commitName = () => {
    if (editingName.value === null) {
      return;
    }
    const value = editingName.value;
    editingName.value = null;
    garden.updateGuildName(guildId.value, value || '');
  };

  const mulchStars: MulchLevel[] = [1, 2, 3, 4, 5];

  const togglePlantGroup = (plantId: string) => {
    expandedPlantGroupId.value = expandedPlantGroupId.value === plantId ? null : plantId;
  };

  const setThingGrowthPhase = (thingId: string, raw: string) => {
    const phase = GROWTH_PHASES_FOR_SELECT.find((option) => option === raw);
    if (raw === '' || phase)
      garden.setGuildThingGrowthPhase(guildId.value, thingId, phase ?? '');
  };

  return {
    editingName,
    displayedName,
    setEditingName,
    commitName,
    mulchStars,
    togglePlantGroup,
    expandedPlantGroupId,
    setThingGrowthPhase,
  };
};
