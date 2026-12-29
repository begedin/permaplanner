import { computed, ref, type Ref, type DeepReadonly } from 'vue';
import {
  buildGardenPicks,
  defaultCatalogPick,
  type PlantPick,
} from '@/catalog/catalogPlantPick';
import type { Guild, MulchLevel } from '@/garden/gardenTypes';
import type { GuildPlantGroupRow } from './guildPlantGroups';
import { GROWTH_PHASES_FOR_SELECT } from '@/plants/guildPlantInstanceStatus';
import { useGardenStore } from '@/garden/useGardenStore';

type PlantEditor =
  { kind: 'add' } | { kind: 'edit'; plantId: string; thingIds: string[] };
export const useGuildEditor = (guildId: Ref<string>, guild: Ref<DeepReadonly<Guild>>) => {
  const garden = useGardenStore();
  const editingName = ref<string | null>(null);
  const plantEditor = ref<PlantEditor | null>(null);
  const selectedPick = ref<PlantPick | null>(null);
  const expandedPlantGroupId = ref<string | null>(null);

  const displayedName = computed(() => editingName.value ?? guild.value.name);

  const gardenPicks = computed(() =>
    buildGardenPicks(garden.plants, garden.resolvedPlant, garden.catalogPlantIds),
  );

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

  const openAddPlantEditor = () => {
    plantEditor.value = { kind: 'add' };
    selectedPick.value = defaultCatalogPick;
  };

  const openEditPlantEditor = (row: GuildPlantGroupRow) => {
    plantEditor.value = {
      kind: 'edit',
      plantId: row.plantId,
      thingIds: row.instances.map((thing) => thing.id),
    };
    selectedPick.value = gardenPicks.value.byId.get(row.plantId)?.guild ?? null;
  };

  const isEditingRow = (row: GuildPlantGroupRow): boolean => {
    const editor = plantEditor.value;
    return editor?.kind === 'edit' && editor.plantId === row.plantId;
  };

  const closePlantEditor = () => {
    plantEditor.value = null;
    selectedPick.value = null;
  };

  const onConfirmPlant = () => {
    if (!selectedPick.value) {
      return;
    }
    const { selection } = selectedPick.value;
    const editor = plantEditor.value;
    if (editor?.kind === 'edit') {
      garden.replaceGuildPlants(guildId.value, editor.thingIds, selection);
    } else {
      garden.addPlantToGuild(guildId.value, selection);
    }
    closePlantEditor();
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
    plantEditor,
    selectedPick,
    gardenPicks,
    setEditingName,
    commitName,
    openAddPlantEditor,
    openEditPlantEditor,
    isEditingRow,
    closePlantEditor,
    onConfirmPlant,
    mulchStars,
    togglePlantGroup,
    expandedPlantGroupId,
    setThingGrowthPhase,
  };
};
