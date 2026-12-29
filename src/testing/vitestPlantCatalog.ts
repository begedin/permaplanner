import { vi } from 'vitest';

// The combobox mounts every option, even when closed.
vi.mock(import('@/data/plantCatalog.json'), async (importOriginal) => {
  const catalog = await importOriginal();
  const species = catalog.default.species.filter(({ id }) =>
    ['unknown', 'apple', 'basil', 'comfrey', 'hibiscus'].includes(id),
  );
  return { ...catalog, species, default: { species } };
});
