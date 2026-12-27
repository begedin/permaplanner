import type { GardenThing, Plant } from './gardenTypes';
import {
  getCultivar,
  getSpecies,
  mergeSpeciesCultivarPhenology,
  plantCatalog,
  type CatalogPhenology,
} from '@/catalog/plantCatalog';
import { plantDisplayLabel, plantSpeciesDisplayLabel } from '@/catalog/resolvePlant';

export type PlantSeasonGroup = {
  resolved: Plant;
  instances: GardenThing[];
  label: string;
  cultivarLabel: string;
  readonly count: number;
  phenology: CatalogPhenology;
};

export const groupPlantsForSeason = (
  things: readonly GardenThing[],
  resolvePlant: (id: string) => Plant,
): PlantSeasonGroup[] => {
  const groups = new Map<string, PlantSeasonGroup>();
  const byPlantId = new Map<string, PlantSeasonGroup>();
  for (const thing of things) {
    let group = byPlantId.get(thing.plantId);
    if (!group) {
      const plant = resolvePlant(thing.plantId);
      const catalogSpecies = getSpecies(plant.speciesId) ?? plantCatalog.species[0];
      const catalogCultivar = plant.cultivarId
        ? getCultivar(catalogSpecies, plant.cultivarId)
        : undefined;
      const resolved = {
        ...plant,
        name: plant.name.trim() || catalogSpecies.name,
        cultivar: plant.cultivar?.trim() || catalogCultivar?.name || null,
      };
      const species = plantSpeciesDisplayLabel(resolved.name, resolved.nameLatin);
      const cultivar = resolved.cultivar ? plantDisplayLabel(resolved) : null;
      const key = JSON.stringify([plant.speciesId, plant.cultivarId, species, cultivar]);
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
          phenology: mergeSpeciesCultivarPhenology(catalogSpecies, catalogCultivar),
        };
        groups.set(key, group);
      }
      byPlantId.set(thing.plantId, group);
    }
    group.instances.push(thing);
  }
  return [...groups.values()];
};
