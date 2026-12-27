import { rectangleShapePath } from '@/map/mapShapeGeometry';
import { useGardenSessionStore } from './useGardenSessionStore';
import { usePlanStateStore } from '@/garden/usePlanStateStore';
import { setActivePinia } from 'pinia';
import { createPinia } from 'pinia';
import { beforeEach, expect, it } from 'vitest';

import type { GardenDocument } from '@/garden/gardenDocument';
import { buildLocalPlanJsonText } from './permaplannerFileExport';
import { useMapScaleStore } from '@/map/useMapScaleStore';
import type { Guild } from '@/garden/gardenTypes';

beforeEach(() => {
  setActivePinia(createPinia());
});

it('hydrates from document snapshot round-trip', async () => {
  const guild: Guild = {
    id: 'g-willow',
    name: 'Willow',
    path: [[[{ x: 1, y: 2 }]]],
    plants: [],
    mulchLevel: 1,
  };
  usePlanStateStore().state.guilds = [guild];
  usePlanStateStore().state.plotBorder = [
    [
      [
        { x: 0, y: 0 },
        { x: 200, y: 0 },
        { x: 100, y: 150 },
        { x: 0, y: 0 },
      ],
    ],
  ];
  usePlanStateStore().state.landmarks = [
    {
      id: 'house',
      name: 'House',
      x: 100,
      y: 50,
      width: 80,
      height: 40,
      rotation: 35,
      path: rectangleShapePath(),
    },
  ];
  usePlanStateStore().state.paths = [
    {
      id: 'walkway',
      name: 'Walkway',
      x: 20,
      y: 40,
      width: 15,
      height: 90,
      rotation: 15,
      path: rectangleShapePath(),
    },
  ];
  useMapScaleStore().setUnit('ft');
  useGardenSessionStore().gardenId = 'g1';
  useGardenSessionStore().gardenName = 'garden.json';

  const snap = useGardenSessionStore().snapshot();
  const parsed = JSON.parse(buildLocalPlanJsonText(snap)) as GardenDocument;

  setActivePinia(createPinia());
  await useGardenSessionStore().hydrateFromDocument(parsed, {
    id: 'g1',
    name: 'garden.json',
  });

  expect(useGardenSessionStore().gardenName).toBe('garden.json');
  expect(useGardenSessionStore().snapshot()).toEqual(snap);
});
