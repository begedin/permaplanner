import type { DeepReadonly } from 'vue';
import type { PlantCatalogFile } from './plantCatalog';
import { getCultivar, getSpecies, plantCatalog } from './plantCatalog';
import type {
  GuildFunction,
  GuildLayer,
  Plant,
  PlantOverrideFields,
  UserPlant,
} from '@/garden/gardenTypes';
import type { PlantIconId } from '@/plants/plantIcons/iconIds';

const applyScalarOverride = <T extends string>(base: T, o?: T): T =>
  o !== undefined ? o : base;

const applyArrayOverride = (
  base: GuildFunction[],
  o?: readonly GuildFunction[],
): GuildFunction[] => (o !== undefined ? [...o] : [...base]);

const applyLayerOverride = (
  base: GuildLayer[],
  o?: readonly GuildLayer[],
): GuildLayer[] => (o !== undefined ? [...o] : [...base]);

const applyPlantOverrideFields = (
  speciesName: string,
  iconId: PlantIconId,
  functions: GuildFunction[],
  layers: GuildLayer[],
  o?: DeepReadonly<PlantOverrideFields>,
): {
  speciesName: string;
  iconId: PlantIconId;
  functions: GuildFunction[];
  layers: GuildLayer[];
} => ({
  speciesName: applyScalarOverride(speciesName, o?.name),
  iconId: applyScalarOverride(iconId, o?.iconId),
  functions: applyArrayOverride(functions, o?.functions),
  layers: applyLayerOverride(layers, o?.layers),
});

/**
 * Resolved display: db species → speciesOverride → db cultivar → cultivarOverride.
 */
export const resolveUserPlant = (
  user: DeepReadonly<UserPlant>,
  catalog: PlantCatalogFile = plantCatalog,
): Plant => {
  const species = getSpecies(user.speciesId) ?? catalog.species[0];

  let speciesName = species.name;
  let iconId = species.defaultIconId;
  let functions = [...species.functions];
  let layers = [...species.layers];

  ({ speciesName, iconId, functions, layers } = applyPlantOverrideFields(
    speciesName,
    iconId,
    functions,
    layers,
    user.speciesOverride,
  ));

  let cultivarName: string | null = null;
  let cultivarLatin: string | undefined;

  if (user.cultivarId !== null) {
    const row = getCultivar(species, user.cultivarId);
    if (row) {
      cultivarName = row.name;
      cultivarLatin = row.name_latin;
      if (row.defaultIconId !== undefined) {
        iconId = row.defaultIconId;
      }
      if (row.functions !== undefined) {
        functions = [...row.functions];
      }
      if (row.layers !== undefined) {
        layers = [...row.layers];
      }
    }
  }

  const co = user.cultivarOverride;
  if (co) {
    if (co.name !== undefined) {
      cultivarName = co.name;
    }
    if (co.iconId !== undefined) {
      iconId = co.iconId;
    }
    if (co.functions !== undefined) {
      functions = [...co.functions];
    }
    if (co.layers !== undefined) {
      layers = [...co.layers];
    }
  }

  return {
    id: user.id,
    speciesId: user.speciesId,
    cultivarId: user.cultivarId,
    name: speciesName,
    cultivar: cultivarName,
    nameLatin: species.name_latin,
    cultivarLatin,
    iconId,
    functions,
    layers,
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
  if (p.cultivarId === null) {
    return speciesLabel;
  }
  const c = p.cultivar?.trim();
  if (!c) {
    return speciesLabel;
  }
  return `${speciesLabel}, ${c}${latinParenthetical(p.cultivarLatin)}`;
};

/** English-only guild list badge label (Latin shown via icon tooltip instead). */
export const plantGuildGroupEnglishLabel = (p: Plant): string => {
  if (p.cultivarId === null) {
    return p.name;
  }
  const c = p.cultivar?.trim();
  return c ? `${p.name}, ${c}` : p.name;
};

/** Latin binomial for compact guild badges; cultivar Latin takes precedence. */
export const plantLatinTooltip = (p: Plant): string | undefined =>
  p.cultivarLatin ?? p.nameLatin;
