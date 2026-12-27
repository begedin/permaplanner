import { expect, it } from 'vitest';

import {
  findPlacedSpecies,
  formatSpeciesCounts,
  listGardenSpecies,
} from './calendarGardenPlants';
import type { UserPlant } from '@/garden/gardenTypes';
import { groupPlantsForSeason } from '@/garden/plantSeasonGroups';
import { resolveUserPlant } from '@/catalog/resolvePlant';
import { gardenThing } from '@/testing/gardenThing';

const fuji = { id: 'fuji', speciesId: 'apple', cultivarId: 'fuji' };
const honeycrisp = { id: 'honeycrisp', speciesId: 'apple', cultivarId: 'honeycrisp' };
const basil = { id: 'basil', speciesId: 'basil', cultivarId: null };

const groupsFor = (...placements: UserPlant[]) =>
  groupPlantsForSeason(
    placements.map(({ id }, index) => gardenThing(String(index), id)),
    (id) => resolveUserPlant(placements.find((plant) => plant.id === id)!),
  );

it('groups plants by normalized names and ranks species by plant count', () => {
  const groups = groupsFor(
    honeycrisp,
    {
      ...fuji,
      speciesOverride: { name: ' Apple ' },
      cultivarOverride: { name: ' Fuji ' },
    },
    {
      ...fuji,
      id: 'other-fuji',
      speciesOverride: { name: ' ' },
      cultivarOverride: { name: ' ' },
    },
    basil,
    basil,
    basil,
    basil,
  );
  expect(listGardenSpecies(groups)).toMatchObject([
    { speciesId: 'basil', plantCount: 4 },
    {
      speciesId: 'apple',
      name: 'Apple',
      nameLatin: 'Malus domestica',
      iconId: 'apple',
      cultivarCount: 2,
      plantCount: 3,
      cultivarLabels: 'Fuji Honeycrisp',
      cultivarLatinLabels: '',
      seasonGroups: [
        {
          cultivarLabel: 'Fuji',
          instances: [{ plantId: 'fuji' }, { plantId: 'other-fuji' }],
          phenology: { harvest: { start: 8, end: 10 } },
        },
        { cultivarLabel: 'Honeycrisp', instances: [{ plantId: 'honeycrisp' }] },
      ],
    },
  ]);
  expect(listGardenSpecies([])).toEqual([]);
});

it('keeps custom names separate even when two catalog cultivars have the same name', () => {
  const renamed = [fuji, honeycrisp].map((plant) => ({
    ...plant,
    id: `renamed-${plant.id}`,
    cultivarOverride: { name: 'Orchard apple' },
  }));
  const groups = groupsFor(fuji, fuji, ...renamed);
  expect(listGardenSpecies(groups)).toMatchObject([
    {
      cultivarCount: 2,
      plantCount: 4,
      seasonGroups: [
        { cultivarLabel: 'Fuji', count: 2 },
        { cultivarLabel: 'Orchard apple', count: 1, resolved: { cultivarId: 'fuji' } },
        {
          cultivarLabel: 'Orchard apple',
          count: 1,
          resolved: { cultivarId: 'honeycrisp' },
        },
      ],
    },
  ]);
});

it('selects only species present in guilds', () => {
  const groups = groupsFor(fuji);
  expect(findPlacedSpecies(groups, 'apple')).toMatchObject({
    speciesId: 'apple',
    name: 'Apple',
  });
  expect(findPlacedSpecies(groups, 'basil')).toBeUndefined();
});

it('formats species counts for display', () => {
  expect(formatSpeciesCounts(1, 1)).toBe('1 cultivar · 1 plant');
  expect(formatSpeciesCounts(2, 5)).toBe('2 cultivars · 5 plants');
});
