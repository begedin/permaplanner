import { computed, type Ref } from 'vue';
import type { GuildFunction, GuildLayer } from '@/garden/gardenTypes';
import { buildGroupedGuildPlants } from './guildPlantGroups';
import { formatGuildMapDimensions, pathBounds } from '@/map/guildPathBounds';
import { groupPlantsForSeason } from '@/garden/plantSeasonGroups';
import { plantGuildGroupEnglishLabel } from '@/catalog/resolvePlant';
import { useGardenStore } from '@/garden/useGardenStore';
import { useMapScaleStore } from '@/map/useMapScaleStore';

export const useGuildSummary = (guildId: Ref<string>) => {
  const garden = useGardenStore();
  const mapScale = useMapScaleStore();
  const guild = computed(() => {
    const g = garden.guilds.find((x) => x.id === guildId.value);
    if (!g) {
      throw new Error(`Guild not found: ${guildId.value}`);
    }
    return g;
  });

  const groupedGuildPlants = computed(() =>
    buildGroupedGuildPlants(guild.value.plants, garden.resolvedPlant),
  );

  const guildFunctions = computed(() => {
    const functionsByName = {
      nitrogen_fixer: { label: 'Nitrogen Fixer', count: 0 },
      dynamic_accumulator: { label: 'Dynamic Accumulator', count: 0 },
      pollinator_attractor: { label: 'Pollinator Attractor', count: 0 },
      pest_repellent: { label: 'Pest Repellent', count: 0 },
      ground_cover: { label: 'Ground Cover', count: 0 },
      wildfire_suppressor: { label: 'Wildfire Suppressor', count: 0 },
      mulcher: { label: 'Mulcher', count: 0 },
      edible: { label: 'Edible', count: 0 },
      medicinal: { label: 'Medicinal', count: 0 },
    } satisfies Record<GuildFunction, { label: string; count: number }>;

    for (const { representativeResolved, count } of groupedGuildPlants.value) {
      for (const fn of new Set(representativeResolved.functions)) {
        functionsByName[fn].count += count;
      }
    }

    return functionsByName;
  });

  const guildLayers = computed(() => {
    const layersByName = {
      overstory: { label: 'Overstory', count: 0 },
      understory: { label: 'Understory', count: 0 },
      shrub: { label: 'Shrub', count: 0 },
      ground_cover: { label: 'Ground Cover', count: 0 },
      vine: { label: 'Vine', count: 0 },
      herb: { label: 'Herb', count: 0 },
      root: { label: 'Root', count: 0 },
    } satisfies Record<GuildLayer, { label: string; count: number }>;

    for (const { representativeResolved, count } of groupedGuildPlants.value) {
      for (const layer of new Set(representativeResolved.layers)) {
        layersByName[layer].count += count;
      }
    }

    return layersByName;
  });

  const placedOnMap = computed(() => guild.value.path.length > 0);

  const guildMapSizeLabel = computed(() => {
    if (!placedOnMap.value) {
      return null;
    }
    return formatGuildMapDimensions(
      pathBounds(guild.value.path.flat(2)),
      mapScale.measurement,
    );
  });

  const guildSeasonGroups = computed(() =>
    groupPlantsForSeason(guild.value.plants, garden.resolvedPlant),
  );

  const compactPlantTags = computed(() =>
    groupedGuildPlants.value.map((row) => ({
      label: plantGuildGroupEnglishLabel(row.representativeResolved),
      plant: row.representativeResolved,
      count: row.count,
    })),
  );

  return {
    guild,
    groupedGuildPlants,
    guildFunctions,
    guildLayers,
    placedOnMap,
    guildMapSizeLabel,
    guildSeasonGroups,
    compactPlantTags,
  };
};
