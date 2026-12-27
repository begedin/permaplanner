import type { GardenThing } from '@/garden/gardenTypes';

export const gardenThing = (id: string, plantId: string): GardenThing => ({
  id,
  plantId,
  nameOrCultivar: plantId,
  x: 0,
  y: 0,
  width: 16,
  height: 16,
});
