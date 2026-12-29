import { expect, it } from 'vitest';

import { listGardenSpecies } from './calendarGardenPlants';
import { searchGardenSpecies } from './calendarSearch';
import { groupPlantsForSeason } from '@/garden/plantSeasonGroups';
import { resolveUserPlant } from '@/catalog/resolvePlant';
import { gardenThing } from '@/testing/gardenThing';

const rows = listGardenSpecies(
  groupPlantsForSeason(
    [gardenThing('tree', 'fuji'), gardenThing('other', 'honeycrisp')],
    (id) =>
      resolveUserPlant({
        id,
        speciesId: 'apple',
        cultivarId: id,
        speciesOverride: id === 'fuji' ? { name: 'Patio tree' } : undefined,
      }),
  ),
);

it('returns all species rows when the query is empty', () => {
  expect(searchGardenSpecies(rows, '   ')).toEqual(rows);
});

it('matches species names and cultivar labels from guild placements', () => {
  const apple = [{ speciesId: 'apple' }];
  expect(searchGardenSpecies(rows, 'Patio tree')).toMatchObject(apple);
  expect(searchGardenSpecies(rows, 'Apple')).toMatchObject(apple);
  expect(searchGardenSpecies(rows, 'fuji')).toMatchObject(apple);
  expect(searchGardenSpecies(rows, 'malus domestica')).toMatchObject(apple);
  expect(searchGardenSpecies(rows, 'basil')).toEqual([]);
});
