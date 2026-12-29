import type { GardenThing, Guild } from '@/garden/gardenTypes';

export const guildWithPlants = (id: string, plants: GardenThing[]): Guild => ({
  id,
  name: id,
  path: [],
  mulchLevel: 1,
  plants,
});

export const gardenThing = (id: string, plantId: string): GardenThing => ({
  id,
  plantId,
  nameOrCultivar: plantId,
  x: 0,
  y: 0,
  width: 16,
  height: 16,
});
