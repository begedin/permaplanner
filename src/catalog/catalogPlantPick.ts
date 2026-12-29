import Fuse from 'fuse.js';
import type { DeepReadonly } from 'vue';
import type { Plant, PlantSelection, UserPlant } from '@/garden/gardenTypes';
import { catalogKey, formatMonthPeriod, plantCatalog } from './plantCatalog';
import {
  plantGuildGroupEnglishLabel,
  plantGuildGroupLabel,
  plantOrigin,
  plantSpeciesDisplayLabel,
  speciesGroupId,
  speciesGroupName,
} from './resolvePlant';

export type PlantPick = {
  id: string;
  selection: PlantSelection;
  rowLabel: string;
  summary?: string;
  inputLabel: string;
  searchText: string;
};

export type PlantPickGroup = {
  id: string;
  label: string;
  picks: PlantPick[];
};

export const catalogGroups = plantCatalog.species
  .filter((species) => species.id !== 'unknown')
  .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
  .map((species) => {
    const { id, name, name_latin, cultivars } = species;
    const label = plantSpeciesDisplayLabel(name, name_latin);
    const defaultLabel = cultivars.length
      ? plantSpeciesDisplayLabel(`${name} (default)`, name_latin)
      : label;
    const picks = [null, ...cultivars].map((cultivar) => {
      const cultivarId = cultivar?.id ?? null;
      const rowLabel = cultivar
        ? plantSpeciesDisplayLabel(cultivar.name, cultivar.name_latin)
        : 'Default';
      return {
        id: catalogKey(id, cultivarId),
        matchName: (cultivar?.name ?? name).toLowerCase(),
        selection: { kind: 'catalog' as const, speciesId: id, cultivarId },
        rowLabel,
        inputLabel: cultivar ? `${label} — ${rowLabel}` : defaultLabel,
        searchText: `${label} ${rowLabel}`.toLowerCase(),
      };
    });
    return { id, label, picks };
  });

export const speciesGroup = {
  id: 'species',
  label: 'Species',
  picks: catalogGroups.map(({ label, picks: [species] }) => ({
    ...species,
    rowLabel: label,
    inputLabel: label,
    searchText: label.toLowerCase(),
  })),
};

export const defaultCatalogPick = catalogGroups[0].picks[0];

const catalogPicksById = new Map(
  catalogGroups.flatMap(({ picks }) => picks.map((pick) => [pick.id, pick] as const)),
);

export const catalogPick = (speciesId: string, cultivarId: string | null) =>
  catalogPicksById.get(catalogKey(speciesId, cultivarId));

export const suggestedCatalogPicks = ({ speciesId, name, cultivar }: Plant) => {
  let species = catalogGroups.find((group) => group.id === speciesId);
  if (!species && cultivar) {
    const speciesName = name.trim().toLowerCase();
    species = catalogGroups.find(({ picks }) => picks[0].matchName === speciesName);
  }
  const options = species ? species.picks.slice(1) : [...catalogPicksById.values()];
  const query = (cultivar || name).trim().toLowerCase();
  const exact = options.filter((pick) => pick.matchName === query);
  // Lemon is both a species and a basil cultivar.
  const preferred = exact.filter((pick) => !!pick.selection.cultivarId === !!cultivar);
  const matches = new Fuse(options, {
    keys: ['rowLabel', 'searchText'],
    ignoreLocation: true,
    threshold: 0.3,
  }).search(query, { limit: 3 });
  const picks = [
    ...new Set([...preferred, ...exact, ...matches.map(({ item }) => item)]),
  ].slice(0, 3);
  if (species) picks.push(species.picks[0]);
  return picks;
};

const profileLabel = (record: DeepReadonly<UserPlant>, plant: Plant) => {
  const { blooming, harvest, spreadM, maturityYears } = record.profile ?? {};
  const details: string[] = [plantOrigin(record)];
  if (spreadM) details.push(`${spreadM} m`);
  if (maturityYears) details.push(`${maturityYears} yr`);
  if (blooming !== undefined)
    details.push(blooming ? `Bloom ${formatMonthPeriod(blooming)}` : 'No bloom');
  if (harvest !== undefined)
    details.push(harvest ? `Harvest ${formatMonthPeriod(harvest)}` : 'No harvest');
  const overrides = [record.speciesOverride, record.cultivarOverride];
  if (overrides.some((traits) => traits?.iconId)) details.push(`${plant.iconId} icon`);
  if (overrides.some((traits) => traits?.functions))
    details.push(plant.functions.join(', ') || 'No functions');
  if (overrides.some((traits) => traits?.layers))
    details.push(plant.layers.join(', ') || 'No layers');
  return details.join(' · ').replaceAll('_', ' ');
};

export const buildGardenPicks = (
  plants: DeepReadonly<UserPlant[]>,
  resolve: (id: string) => Plant,
  catalogPlantIds: ReadonlyMap<string, string>,
) => {
  const rows = plants.map((record) => {
    const plant = resolve(record.id);
    const name = plantGuildGroupEnglishLabel(plant);
    return { record, plant, name, key: name.trim().toLowerCase() };
  });
  const names = Map.groupBy(rows, (row) => row.key);
  const labelCounts = new Map<string, number>();
  const species = Map.groupBy(rows, (row) => speciesGroupId(row.plant));
  const savedGroups: PlantPickGroup[] = [];
  const local: PlantPick[] = [];
  const byId = new Map<string, { saved: PlantPick; guild: PlantPick; detail: string }>();
  const byLabel = (a: PlantPick, b: PlantPick) => a.rowLabel.localeCompare(b.rowLabel);

  for (const [id, members] of species) {
    const heading = speciesGroupName(members.map(({ plant }) => plant));
    const label = plantSpeciesDisplayLabel(heading, members[0].plant.nameLatin);
    const options = members.map((row) => ({
      ...row,
      duplicate: names.get(row.key)!.length > 1,
      rowLabel:
        heading === row.plant.name ? row.plant.cultivar || row.plant.name : row.name,
    }));
    const rowLabels = Map.groupBy(options, (option) => option.rowLabel.toLowerCase());
    for (const matches of rowLabels.values()) {
      if (matches.every((row) => row.key === matches[0].key)) continue;
      for (const row of matches) {
        row.duplicate = true;
        row.rowLabel = row.name;
      }
    }

    const picks: PlantPick[] = [];
    for (const { record, plant, name, key, rowLabel, duplicate } of options) {
      let detail = '';
      if (duplicate) {
        detail = profileLabel(record, plant);
        const labelKey = JSON.stringify([key, detail]);
        const count = (labelCounts.get(labelKey) ?? 0) + 1;
        labelCounts.set(labelKey, count);
        if (count > 1) detail += ` #${count}`;
      }
      const suffix = detail ? ` · ${detail}` : '';
      const fullLabel = plantGuildGroupLabel(plant) + suffix;

      const saved: PlantPick = {
        id: `saved:${plant.id}`,
        selection: { kind: 'saved', plantId: plant.id },
        rowLabel: rowLabel + suffix,
        inputLabel: name + suffix,
        searchText: `${heading} ${fullLabel}`.toLowerCase(),
      };
      picks.push(saved);

      const catalog = catalogPick(plant.speciesId, plant.cultivarId);
      const guild =
        catalog && catalogPlantIds.get(catalog.id) === plant.id
          ? catalog
          : { ...saved, rowLabel: fullLabel, inputLabel: fullLabel };
      if (guild.selection.kind === 'saved') local.push(guild);
      byId.set(plant.id, { saved, guild, detail });
    }
    savedGroups.push({ id, label, picks: picks.sort(byLabel) });
  }

  savedGroups.sort((a, b) => a.label.localeCompare(b.label));
  const guildGroups = local.length
    ? [
        { id: 'saved', label: 'Your garden', picks: local.sort(byLabel) },
        ...catalogGroups,
      ]
    : catalogGroups;
  return { savedGroups, guildGroups, byId };
};
