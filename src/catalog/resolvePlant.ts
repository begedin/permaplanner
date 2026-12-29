import type { DeepReadonly } from 'vue';
import type { PlantCatalogFile } from './plantCatalog';
import {
  catalogPlantDetails,
  getCultivar,
  getSpecies,
  mergeSpeciesCultivarPhenology,
  plantCatalog,
} from './plantCatalog';
import type { Plant, UserPlant } from '@/garden/gardenTypes';

export const isUnidentified = (plant: DeepReadonly<UserPlant>) =>
  plant.speciesId === 'unknown' && !plant.speciesOverride?.name?.trim();

export const speciesGroupId = (plant: Plant) =>
  plant.speciesId === 'unknown' && !plant.unidentified
    ? `custom-${plant.name.toLowerCase()}`
    : plant.speciesId;

export const speciesGroupName = (plants: Plant[]) => {
  const first = plants[0];
  if (plants.every((plant) => plant.name === first.name)) return first.name;
  const species = getSpecies(first.speciesId);
  if (species && species.id !== 'unknown') return species.name;
  return plants.map((plant) => plant.name).sort()[0];
};

export const plantOrigin = (plant: DeepReadonly<UserPlant>) => {
  if (isUnidentified(plant)) return 'unidentified';
  const species = getSpecies(plant.speciesId);
  if (!species || species.id === 'unknown') return 'custom';
  if (plant.cultivarId && !getCultivar(species, plant.cultivarId)) return 'custom';
  if (!plant.cultivarId && plant.cultivarOverride?.name?.trim()) return 'custom';

  const hasTraits = [plant.speciesOverride, plant.cultivarOverride].some(
    (traits) =>
      traits?.name?.trim() ||
      traits?.iconId !== undefined ||
      traits?.functions !== undefined ||
      traits?.layers !== undefined,
  );
  const hasProfile = Object.values(plant.profile ?? {}).some(
    (value) => value !== undefined,
  );
  return hasTraits || hasProfile ? 'customized' : 'catalog';
};

export type PlantTrait = 'functions' | 'layers' | 'iconId';

export const traitSlot = (plant: UserPlant, field: PlantTrait) => {
  if (plant.cultivarOverride?.[field] !== undefined) return 'cultivarOverride';
  const { cultivar } = catalogPlantDetails(plant);
  const catalogField = field === 'iconId' ? 'defaultIconId' : field;
  return cultivar && catalogField in cultivar ? 'cultivarOverride' : 'speciesOverride';
};

export const sameChoices = (a?: readonly string[], b?: readonly string[]) => {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.every((choice) => b.includes(choice)) && b.every((choice) => a.includes(choice))
  );
};

export const resolveUserPlant = (
  user: DeepReadonly<UserPlant>,
  catalog: PlantCatalogFile = plantCatalog,
): Plant => {
  const { species, cultivar, growth } = catalogPlantDetails(user, catalog);
  const { speciesOverride, cultivarOverride } = user;
  const seasons = mergeSpeciesCultivarPhenology(species, cultivar);
  const {
    blooming = seasons.blooming,
    harvest = seasons.harvest,
    spreadM,
    maturityYears,
  } = user.profile ?? {};
  return {
    blooming: blooming ?? undefined,
    harvest: harvest ?? undefined,
    spreadM: spreadM ?? growth?.spreadM,
    maturityYears: maturityYears ?? growth?.maturityYears,
    id: user.id,
    speciesId: user.speciesId,
    cultivarId: user.cultivarId,
    ...(isUnidentified(user) && { unidentified: true }),
    name: speciesOverride?.name?.trim() || species.name,
    cultivar: cultivarOverride?.name?.trim() || cultivar?.name || null,
    nameLatin: species.name_latin,
    cultivarLatin: cultivar?.name_latin,
    iconId:
      cultivarOverride?.iconId ??
      cultivar?.defaultIconId ??
      speciesOverride?.iconId ??
      species.defaultIconId,
    functions: [
      ...(cultivarOverride?.functions ??
        cultivar?.functions ??
        speciesOverride?.functions ??
        species.functions),
    ],
    layers: [
      ...(cultivarOverride?.layers ??
        cultivar?.layers ??
        speciesOverride?.layers ??
        species.layers),
    ],
  };
};

const latinParenthetical = (latin: string | undefined): string =>
  latin ? ` (${latin})` : '';

/** Species heading with optional Latin binomial for display. */
export const plantSpeciesDisplayLabel = (name: string, nameLatin?: string): string =>
  `${name}${latinParenthetical(nameLatin)}`;

export const plantDisplayLabel = (p: Plant): string => {
  if (p.cultivar) {
    return `${p.cultivar}${latinParenthetical(p.cultivarLatin)}`;
  }
  return plantSpeciesDisplayLabel(p.name, p.nameLatin);
};

/** Guild card list: species only for the default cultivar; `Species, Cultivar` when a specific cultivar is selected. */
export const plantGuildGroupLabel = (p: Plant): string => {
  const speciesLabel = plantSpeciesDisplayLabel(p.name, p.nameLatin);
  const c = p.cultivar?.trim();
  if (!c) {
    return speciesLabel;
  }
  return `${speciesLabel}, ${c}${latinParenthetical(p.cultivarLatin)}`;
};

/** English-only guild list badge label (Latin shown via icon tooltip instead). */
export const plantGuildGroupEnglishLabel = (p: Plant): string => {
  const c = p.cultivar?.trim();
  return c ? `${p.name}, ${c}` : p.name;
};

/** Latin binomial for compact guild badges; cultivar Latin takes precedence. */
export const plantLatinTooltip = (p: Plant): string | undefined =>
  p.cultivarLatin ?? p.nameLatin;
