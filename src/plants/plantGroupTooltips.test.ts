import { expect, it } from 'vitest';
import { buildGroupedGuildPlants } from '@/guilds/guildPlantGroups';
import {
  functionLabelTooltip,
  layerLabelTooltip,
  seasonCalendarMonths,
} from './plantGroupTooltips';
import { resolveUserPlant } from '@/catalog/resolvePlant';
import { gardenThing } from '@/testing/gardenThing';

it('lists the plants with each guild function and layer', () => {
  const rows = buildGroupedGuildPlants(
    [gardenThing('tree', 'apple'), gardenThing('herb', 'basil')],
    (id) => resolveUserPlant({ id, speciesId: id, cultivarId: null }),
  );
  expect(functionLabelTooltip(rows, 'edible', 'Edible')).toBe(
    'Edible: Apple (Malus domestica), Basil (Ocimum basilicum)',
  );
  expect(functionLabelTooltip(rows, 'mulcher', 'Mulcher')).toBe('Mulcher: none');
  expect(layerLabelTooltip(rows, 'herb', 'Herb')).toBe('Herb: Basil (Ocimum basilicum)');
});

it('uses the same plants for monthly counts and tooltips and lists each group once in the header', () => {
  const months = seasonCalendarMonths([
    {
      label: 'Basil',
      count: 2,
      phenology: resolveUserPlant({
        id: 'basil',
        speciesId: 'basil',
        cultivarId: null,
        profile: { harvest: { start: 9, end: 9 } },
      }),
    },
    {
      label: 'Apple',
      count: 5,
      phenology: resolveUserPlant({ id: 'apple', speciesId: 'apple', cultivarId: null }),
    },
  ]);
  expect(months.map((m) => m.harvest.count)).toEqual([
    0, 0, 0, 0, 0, 0, 0, 5, 7, 5, 0, 0,
  ]);
  expect(months.map((m) => m.blooming.count)).toEqual([
    0, 0, 0, 5, 5, 0, 2, 2, 2, 0, 0, 0,
  ]);
  expect(months[6]).toMatchObject({
    title: 'Jul: Basil ×2',
    blooming: { title: 'Jul bloom: Basil ×2' },
  });
  expect(months[7]).toMatchObject({
    title: 'Aug: Apple ×5, Basil ×2',
    harvest: { title: 'Aug harvest: Apple ×5' },
  });
  expect(months[8]?.title).toBe('Sep: Apple ×5, Basil ×2');
});
