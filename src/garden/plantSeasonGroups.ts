import type { GardenThing, Plant } from './gardenTypes';
import type { CatalogPhenology } from '@/catalog/plantCatalog';
import {
  plantDisplayLabel,
  plantSpeciesDisplayLabel,
  speciesGroupId,
} from '@/catalog/resolvePlant';

export type PlantSeasonGroup = {
  resolved: Plant;
  instances: GardenThing[];
  label: string;
  cultivarLabel: string;
  readonly count: number;
  phenology: CatalogPhenology;
};

export const seasonCultivarId = (plant: Plant) =>
  plant.cultivarId ?? (plant.cultivar ? `custom-${plant.id}` : null);

export const groupPlantsForSeason = (
  things: readonly GardenThing[],
  resolvePlant: (id: string) => Plant,
): PlantSeasonGroup[] => {
  const groups = new Map<string, PlantSeasonGroup>();
  const byPlantId = new Map<string, PlantSeasonGroup>();
  for (const thing of things) {
    let group = byPlantId.get(thing.plantId);
    if (!group) {
      const resolved = resolvePlant(thing.plantId);
      if (resolved.unidentified) continue;
      const species = plantSpeciesDisplayLabel(resolved.name, resolved.nameLatin);
      const cultivar = resolved.cultivar ? plantDisplayLabel(resolved) : null;
      const { blooming, harvest } = resolved;
      const key = JSON.stringify([
        resolved.speciesId,
        seasonCultivarId(resolved),
        resolved.speciesId === 'unknown' ? speciesGroupId(resolved) : species,
        cultivar,
        blooming?.start,
        blooming?.end,
        harvest?.start,
        harvest?.end,
      ]);
      group = groups.get(key);
      if (!group) {
        group = {
          resolved,
          instances: [],
          label: cultivar ? `${species}, ${cultivar}` : species,
          cultivarLabel: cultivar ?? species,
          get count() {
            return this.instances.length;
          },
          phenology: { blooming, harvest },
        };
        groups.set(key, group);
      }
      byPlantId.set(thing.plantId, group);
    }
    group.instances.push(thing);
  }
  return [...groups.values()];
};
