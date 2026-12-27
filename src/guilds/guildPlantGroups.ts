import type { GardenThing, Plant } from '@/garden/gardenTypes';
import { plantGuildGroupLabel } from '@/catalog/resolvePlant';

export type GuildPlantGroupRow = {
  plantId: string;
  label: string;
  count: number;
  instances: readonly GardenThing[];
  representativeResolved: Plant;
};

export const buildGroupedGuildPlants = (
  things: readonly GardenThing[],
  resolvePlant: (plantId: string) => Plant,
): GuildPlantGroupRow[] => {
  const byPlantId = new Map<string, GardenThing[]>();
  for (const thing of things) {
    const group = byPlantId.get(thing.plantId);
    if (group) group.push(thing);
    else byPlantId.set(thing.plantId, [thing]);
  }

  const rows: GuildPlantGroupRow[] = [...byPlantId].map(([plantId, group]) => {
    const plant = resolvePlant(plantId);
    return {
      plantId: plant.id,
      label: plantGuildGroupLabel(plant),
      count: group.length,
      instances: group,
      representativeResolved: plant,
    };
  });

  rows.sort((a, b) => {
    const byName = a.representativeResolved.name.localeCompare(
      b.representativeResolved.name,
    );
    if (byName !== 0) {
      return byName;
    }
    return (a.representativeResolved.cultivarId ?? '').localeCompare(
      b.representativeResolved.cultivarId ?? '',
    );
  });
  return rows;
};
