import type { DeepReadonly } from 'vue';
import type { PlantOverrideFields, UserPlant } from '@/garden/gardenTypes';
import { catalogKey, type CatalogMonthPeriod } from './plantCatalog';
import { plantOrigin, resolveUserPlant, sameChoices, traitSlot } from './resolvePlant';

const adoptionFields = [
  ['name', 'Species name'],
  ['cultivar', 'Cultivar name'],
  ['iconId', 'Icon'],
  ['functions', 'Guild functions'],
  ['layers', 'Guild layers'],
  ['blooming', 'Bloom'],
  ['harvest', 'Harvest'],
  ['spreadM', 'Mature width (m)'],
  ['maturityYears', 'Years to maturity'],
] as const;

export type AdoptionField = (typeof adoptionFields)[number][0];

const samePeriod = (a?: CatalogMonthPeriod | null, b?: CatalogMonthPeriod | null) =>
  a === b || (!!a && !!b && a.start === b.start && a.end === b.end);

const sameTraits = (
  a: DeepReadonly<PlantOverrideFields> = {},
  b: DeepReadonly<PlantOverrideFields> = {},
) =>
  (a.name?.trim() || '') === (b.name?.trim() || '') &&
  a.iconId === b.iconId &&
  sameChoices(a.functions, b.functions) &&
  sameChoices(a.layers, b.layers);

// Explicit overrides can diverge from inherited values when the catalog changes.
const matchingProfiles = (plants: DeepReadonly<UserPlant[]>, linked: UserPlant) => {
  const key = catalogKey(linked.speciesId, linked.cultivarId);
  const affectedIds = new Set([linked.id]);
  const separateIds: string[] = [];
  let existingId: string | undefined;
  let sourceMatches = false;
  for (const plant of plants) {
    if (catalogKey(plant.speciesId, plant.cultivarId) !== key) continue;
    const isSource = plant.id === linked.id;
    if (!isSource && plantOrigin(plant) === 'custom') continue;
    const same =
      sameTraits(plant.speciesOverride, linked.speciesOverride) &&
      sameTraits(plant.cultivarOverride, linked.cultivarOverride) &&
      plant.profile?.spreadM === linked.profile?.spreadM &&
      plant.profile?.maturityYears === linked.profile?.maturityYears &&
      samePeriod(plant.profile?.blooming, linked.profile?.blooming) &&
      samePeriod(plant.profile?.harvest, linked.profile?.harvest);
    if (isSource) sourceMatches = same;
    else if (same) {
      existingId ??= plant.id;
      affectedIds.add(plant.id);
    } else separateIds.push(plant.id);
  }
  return {
    linked,
    targetId: existingId ?? linked.id,
    affectedIds,
    separateIds,
    unchanged: sourceMatches && affectedIds.size === 1,
  };
};

export type CatalogAdoptionPlan = ReturnType<typeof matchingProfiles>;

export const previewCatalogAdoption = (
  plants: DeepReadonly<UserPlant[]>,
  draft: DeepReadonly<UserPlant>,
  target: Pick<UserPlant, 'speciesId' | 'cultivarId'>,
  keep: readonly AdoptionField[],
) => {
  const current = resolveUserPlant(draft);
  const linked: UserPlant = {
    id: draft.id,
    speciesId: target.speciesId,
    cultivarId: target.cultivarId,
  };
  const defaults = resolveUserPlant(linked);
  const { speciesOverride, cultivarOverride, profile } = draft;
  const overrides = {
    ...profile,
    ...speciesOverride,
    ...cultivarOverride,
    name: speciesOverride?.name,
    cultivar: cultivarOverride?.name,
  };
  const changes = [];
  for (const [field, label] of adoptionFields) {
    const cleared = overrides[field] === null;
    const before = cleared ? null : current[field];
    const after = defaults[field];
    let same = before === after;
    if (field === 'functions' || field === 'layers') {
      same = sameChoices(current[field], defaults[field]);
    } else if (field === 'blooming' || field === 'harvest') {
      same = !cleared && samePeriod(current[field], defaults[field]);
    }
    if (same && overrides[field] === undefined) continue;

    const canKeep = cleared || before != null;
    changes.push({ field, label, before, after, same, canKeep });
    if (!canKeep || !keep.includes(field)) continue;

    if (field === 'name' || field === 'cultivar') {
      const slot = field === 'name' ? 'speciesOverride' : 'cultivarOverride';
      linked[slot] = { ...linked[slot], name: current[field] ?? undefined };
    } else if (field === 'iconId' || field === 'functions' || field === 'layers') {
      const slot = traitSlot(linked, field);
      linked[slot] = { ...linked[slot], [field]: before };
    } else {
      linked.profile = { ...linked.profile, [field]: before };
    }
  }
  return {
    changes,
    plan: matchingProfiles(plants, linked),
    origin: plantOrigin(linked),
    result: resolveUserPlant(linked),
  };
};
