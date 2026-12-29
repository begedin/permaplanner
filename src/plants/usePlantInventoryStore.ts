import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import { previewCatalogAdoption, type AdoptionField } from '@/catalog/catalogAdoption';
import { buildGardenPicks, type PlantPick } from '@/catalog/catalogPlantPick';
import { plantOrigin } from '@/catalog/resolvePlant';
import { useGardenSessionStore } from '@/session/useGardenSessionStore';
import type { GardenThing, UserPlant } from '@/garden/gardenTypes';
import { useGardenStore } from '@/garden/useGardenStore';

type PlantGuild = {
  id: string;
  name: string;
  individuals: GardenThing[];
};

export type PlantInventoryEntry = {
  pick: PlantPick;
  origin: ReturnType<typeof plantOrigin>;
  count: number;
  guilds: PlantGuild[];
};

export const usePlantInventoryStore = defineStore('plantInventory', () => {
  const garden = useGardenStore();
  const session = useGardenSessionStore();
  const search = ref('');
  const guildId = ref('');
  const status = ref<PlantInventoryEntry['origin'] | ''>('');

  watch(
    () => session.gardenId,
    () => {
      search.value = '';
      guildId.value = '';
      status.value = '';
    },
  );
  watch(
    () => garden.guilds.map((guild) => guild.id),
    (ids) => {
      if (!ids.includes(guildId.value)) guildId.value = '';
    },
  );

  const picks = computed(() =>
    buildGardenPicks(garden.plants, garden.resolvedPlant, garden.catalogPlantIds),
  );

  const byId = computed(() => {
    const inventory = new Map<string, PlantInventoryEntry>();
    for (const plant of garden.plants) {
      inventory.set(plant.id, {
        pick: picks.value.byId.get(plant.id)!.saved,
        origin: plantOrigin(plant),
        count: 0,
        guilds: [],
      });
    }
    for (const guild of garden.guilds) {
      for (const [id, individuals] of Map.groupBy(
        guild.plants,
        (thing) => thing.plantId,
      )) {
        const entry = inventory.get(id);
        if (!entry) continue;
        entry.count += individuals.length;
        entry.guilds.push({
          id: guild.id,
          name: guild.name || 'Unnamed guild',
          individuals,
        });
      }
    }
    return inventory;
  });

  const previewAdoption = (
    draft: UserPlant,
    target: Pick<UserPlant, 'speciesId' | 'cultivarId'>,
    keep: AdoptionField[],
  ) => {
    const preview = previewCatalogAdoption(garden.plants, draft, target, keep);
    const guildNames = new Map<string, string>();
    let count = 0;
    for (const id of preview.plan.affectedIds) {
      const entry = byId.value.get(id)!;
      count += entry.count;
      for (const guild of entry.guilds) guildNames.set(guild.id, guild.name);
    }
    const otherCount = preview.plan.separateIds.reduce(
      (total, id) => total + byId.value.get(id)!.count,
      0,
    );
    return { ...preview, count, otherCount, guilds: [...guildNames.values()] };
  };

  const groups = computed(() =>
    picks.value.savedGroups
      .map((group) => ({
        ...group,
        picks: group.picks.flatMap((pick) => {
          if (pick.selection.kind !== 'saved') return [];
          const { count, guilds, origin } = byId.value.get(pick.selection.plantId)!;
          if (status.value && status.value !== origin) return [];
          if (guildId.value && !guilds.some((guild) => guild.id === guildId.value))
            return [];
          const names = guilds.map((guild) => guild.name).join(', ');
          const summary = count === 1 ? '1 plant' : `${count} plants`;
          return {
            ...pick,
            searchText: pick.searchText + ' ' + names.toLowerCase(),
            summary: names ? `${summary} · ${names}` : summary,
          };
        }),
      }))
      .filter((group) => group.picks.length),
  );

  return { search, guildId, status, picks, byId, groups, previewAdoption };
});
