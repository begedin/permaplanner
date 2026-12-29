import { defaultCatalogPick } from '@/catalog/catalogPlantPick';
import type { UserPlant } from '@/garden/gardenTypes';
import { uuid } from '@/garden/utils';

export const creationLabels = {
  catalog: 'New from catalog',
  custom: 'New custom species',
  cultivar: 'New custom cultivar',
};

export type PlantCreation = keyof typeof creationLabels;
export type PlantEditorMode = PlantCreation | 'edit';

export const newPlant = (mode: PlantCreation, query = ''): UserPlant => {
  const name = query.trim();
  return {
    id: uuid(),
    speciesId: mode === 'catalog' ? defaultCatalogPick.selection.speciesId : 'unknown',
    cultivarId: null,
    ...(name && mode === 'custom' && { speciesOverride: { name } }),
    ...(name && mode === 'cultivar' && { cultivarOverride: { name } }),
  };
};
