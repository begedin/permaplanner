import rawCatalog from '@/data/plantCatalog.json';
import type { GuildFunction, GuildLayer } from '@/garden/gardenTypes';
import type { PlantIconId } from '@/plants/plantIcons/iconIds';

/** Inclusive calendar months (1 = Jan … 12 = Dec). If `start` > `end`, the range wraps into the next year (e.g. Oct–Apr). */
export type CatalogMonthPeriod = { start: number; end: number };

export const CATALOG_MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/** Two-letter month keys (Jun/Jul → Jn/Jl) for compact calendars. */
export const CATALOG_MONTH_LABELS_2 = [
  'Ja',
  'Fe',
  'Mr',
  'Ap',
  'My',
  'Jn',
  'Jl',
  'Au',
  'Se',
  'Oc',
  'No',
  'De',
] as const;

const MONTH_LABELS = CATALOG_MONTH_LABELS;

export const formatMonthPeriod = (p: CatalogMonthPeriod): string => {
  const s = MONTH_LABELS[p.start - 1];
  const e = MONTH_LABELS[p.end - 1];
  if (!s || !e) {
    return '';
  }
  return s === e ? s : `${s}–${e}`;
};

export type CatalogPhenology = {
  blooming?: CatalogMonthPeriod;
  harvest?: CatalogMonthPeriod;
};

export type CatalogGrowth = {
  spreadM: number;
  maturityYears?: number;
  source: string;
  timingSource?: string;
  timingNote?: string;
};

/** Cultivar row: include optional fields only when they differ from the species defaults. */
export type CatalogCultivar = {
  id: string;
  name: string;
  growth?: CatalogGrowth;
  /** Latin binomial or cultivar epithet; used for search, not primary UI label. */
  name_latin?: string;
  defaultIconId?: PlantIconId;
  functions?: GuildFunction[];
  layers?: GuildLayer[];
  /** Omit to inherit species. `null` clears inherited species phenology for this aspect. */
  blooming?: CatalogMonthPeriod | null;
  /** Omit to inherit species. `null` clears inherited species phenology for this aspect. */
  harvest?: CatalogMonthPeriod | null;
};

export type CatalogSpecies = {
  id: string;
  name: string;
  growth?: CatalogGrowth;
  rootstockSpreadsM?: Record<string, number>;
  /** Latin binomial; used for search, not primary UI label. */
  name_latin?: string;
  defaultIconId: PlantIconId;
  functions: GuildFunction[];
  layers: GuildLayer[];
  blooming?: CatalogMonthPeriod;
  harvest?: CatalogMonthPeriod;
  cultivars: CatalogCultivar[];
};

export type PlantCatalogFile = {
  species: CatalogSpecies[];
};

export const plantCatalog = rawCatalog as PlantCatalogFile;

export const catalogKey = (speciesId: string, cultivarId: string | null) =>
  `${speciesId}::${cultivarId ?? ''}`;

export const getSpecies = (
  id: string,
  catalog = plantCatalog,
): CatalogSpecies | undefined => catalog.species.find((s) => s.id === id);

export const getCultivar = (
  species: CatalogSpecies,
  cultivarId: string,
): CatalogCultivar | undefined => species.cultivars.find((c) => c.id === cultivarId);

export const catalogPlantDetails = (
  plant: { speciesId: string; cultivarId: string | null },
  catalog = plantCatalog,
) => {
  const species = getSpecies(plant.speciesId, catalog) ?? catalog.species[0];
  const cultivar = plant.cultivarId ? getCultivar(species, plant.cultivarId) : undefined;
  return { species, cultivar, growth: cultivar?.growth ?? species.growth };
};

export const mergeSpeciesCultivarPhenology = (
  species: CatalogSpecies,
  cultivar: CatalogCultivar | undefined,
): CatalogPhenology => {
  const period = (key: 'blooming' | 'harvest') =>
    cultivar && Object.hasOwn(cultivar, key)
      ? (cultivar[key] ?? undefined)
      : species[key];
  return { blooming: period('blooming'), harvest: period('harvest') };
};

export const formatPhenologySummary = (ph: CatalogPhenology): string | null => {
  const parts: string[] = [];
  if (ph.blooming) {
    parts.push(`Bloom ${formatMonthPeriod(ph.blooming)}`);
  }
  if (ph.harvest) {
    parts.push(`Harvest ${formatMonthPeriod(ph.harvest)}`);
  }
  return parts.length > 0 ? parts.join(' · ') : null;
};

/** True if `month` (1–12) lies in the inclusive period; supports wrap when start > end. */
export const isMonthInCatalogPeriod = (
  month: number,
  period: CatalogMonthPeriod,
): boolean => {
  if (month < 1 || month > 12) {
    return false;
  }
  const { start, end } = period;
  if (start <= end) {
    return month >= start && month <= end;
  }
  return month >= start || month <= end;
};

/** Guild calendar: harvest months when available; otherwise blooming months. */
export const resolveGuildCalendarPeriod = (
  ph: CatalogPhenology,
): CatalogMonthPeriod | null => ph.harvest ?? ph.blooming ?? null;
