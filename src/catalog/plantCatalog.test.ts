import { expect, it } from 'vitest';

import {
  CATALOG_MONTH_LABELS_2,
  formatMonthPeriod,
  formatPhenologySummary,
  getSpecies,
  isMonthInCatalogPeriod,
  mergeSpeciesCultivarPhenology,
  resolveGuildCalendarPeriod,
} from './plantCatalog';
import { resolveUserPlant } from './resolvePlant';
import { suggestedCatalogPicks } from './catalogPlantPick';

const plant = (speciesId: string, cultivarId: string | null = null) =>
  resolveUserPlant({ id: speciesId, speciesId, cultivarId });

it.each([
  ['lemon', null, { ...plant('unknown'), name: 'lemon' }],
  ['basil', 'lemon', { ...plant('basil'), cultivar: 'Lemon' }],
  [
    'white_willow',
    'common',
    { ...plant('unknown'), name: 'White willow', cultivar: 'Common' },
  ],
])('ranks %s first when names overlap', (speciesId, cultivarId, local) => {
  const [first] = suggestedCatalogPicks(local);
  expect(first.selection).toMatchObject({ speciesId, cultivarId });
});

it('exposes twelve two-letter month labels', () => {
  expect(CATALOG_MONTH_LABELS_2).toHaveLength(12);
  expect(CATALOG_MONTH_LABELS_2.every((s) => s.length === 2)).toBe(true);
});

it('formats same-month and multi-month periods', () => {
  expect(formatMonthPeriod({ start: 4, end: 4 })).toBe('Apr');
  expect(formatMonthPeriod({ start: 4, end: 6 })).toBe('Apr–Jun');
});

it('formats wrapped periods (harvest across year boundary)', () => {
  expect(formatMonthPeriod({ start: 10, end: 4 })).toBe('Oct–Apr');
});

it('resolves phenology from catalog species', () => {
  expect(plant('apple')).toMatchObject({
    blooming: { start: 4, end: 5 },
    harvest: { start: 8, end: 10 },
  });
});

it('inherits species phenology when cultivar omits blooming and harvest', () => {
  expect(plant('rosehip', 'dog_rose')).toMatchObject({
    blooming: { start: 5, end: 7 },
    harvest: { start: 9, end: 11 },
  });
});

it('treats cultivar harvest null as clearing inherited species harvest', () => {
  const ornamental = plant('rosehip', 'ornamental');
  expect(ornamental).toMatchObject({
    blooming: { start: 5, end: 10 },
  });
  expect(ornamental.harvest).toBeUndefined();
  expect(formatPhenologySummary(ornamental)).toBe('Bloom May–Oct');
  expect(resolveGuildCalendarPeriod(ornamental)).toEqual({
    start: 5,
    end: 10,
  });
});

it('treats cultivar blooming null as clearing inherited species blooming', () => {
  const cultivar = { id: 'c', name: 'C', blooming: null };
  expect(mergeSpeciesCultivarPhenology(getSpecies('apple')!, cultivar)).toEqual({
    blooming: undefined,
    harvest: { start: 8, end: 10 },
  });
});

it('returns empty phenology for unknown species id', () => {
  expect(plant('not_a_real_id')).toMatchObject({
    blooming: undefined,
    harvest: undefined,
  });
});

it('summarizes phenology for guild display', () => {
  expect(
    formatPhenologySummary({
      blooming: { start: 5, end: 6 },
      harvest: { start: 7, end: 8 },
    }),
  ).toBe('Bloom May–Jun · Harvest Jul–Aug');
  expect(formatPhenologySummary(plant('basil'))).toBe('Bloom Jul–Sep');
});

it('returns null summary when catalog entry has no phenology', () => {
  expect(formatPhenologySummary(plant('banana'))).toBeNull();
});

it('detects months inside inclusive and wrapped periods', () => {
  expect(isMonthInCatalogPeriod(5, { start: 4, end: 6 })).toBe(true);
  expect(isMonthInCatalogPeriod(3, { start: 4, end: 6 })).toBe(false);
  expect(isMonthInCatalogPeriod(1, { start: 10, end: 4 })).toBe(true);
  expect(isMonthInCatalogPeriod(7, { start: 10, end: 4 })).toBe(false);
});

it('resolves guild calendar to harvest when present else bloom', () => {
  expect(
    resolveGuildCalendarPeriod({
      blooming: { start: 4, end: 5 },
      harvest: { start: 8, end: 10 },
    }),
  ).toEqual({ start: 8, end: 10 });
  expect(resolveGuildCalendarPeriod({ blooming: { start: 5, end: 6 } })).toEqual({
    start: 5,
    end: 6,
  });
  expect(resolveGuildCalendarPeriod({})).toBeNull();
});

it('uses the bloom calendar for sterile snowball viburnum', () => {
  const phenology = plant('viburnum', 'snowball');
  expect(phenology).toMatchObject({
    blooming: { start: 4, end: 5 },
    harvest: undefined,
  });
  expect(resolveGuildCalendarPeriod(phenology)).toEqual({ start: 4, end: 5 });
});

it('includes autumn harvests for primocane raspberries without extending summer cultivars', () => {
  expect(
    ['heritage', 'fall_gold', 'tulameen'].map((cultivarId) => {
      const phenology = plant('raspberry', cultivarId);
      return { cultivarId, period: resolveGuildCalendarPeriod(phenology) };
    }),
  ).toEqual([
    { cultivarId: 'heritage', period: { start: 8, end: 10 } },
    { cultivarId: 'fall_gold', period: { start: 8, end: 10 } },
    { cultivarId: 'tulameen', period: { start: 7, end: 8 } },
  ]);
});
