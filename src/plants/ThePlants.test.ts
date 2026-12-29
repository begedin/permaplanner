import '@/testing/vitestPlantCatalog';
import type { UserPlant } from '@/garden/gardenTypes';
import { useGardenStore } from '@/garden/useGardenStore';
import { usePlanCommandHistory } from '@/garden/usePlanCommandHistory';
import { usePlanStateStore } from '@/garden/usePlanStateStore';
import * as gardensApi from '@/api/gardens';
import { useGardenSessionStore } from '@/session/useGardenSessionStore';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/vue';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { createTestingPinia } from '@pinia/testing';

import { createAuthedTestRouter } from '@/testing/authedTestSession';
import { gardenThing, guildWithPlants } from '@/testing/gardenThing';
import ThePlants from './ThePlants.vue';
import { setActivePinia } from 'pinia';
import { PLANT_ICON_IDS } from './plantIcons/iconIds';

vi.mock('@/api/gardens');

beforeEach(() => {
  setActivePinia(createTestingPinia({ createSpy: vi.fn, stubActions: false }));
});

afterEach(cleanup);

const renderPlants = async () => {
  const router = await createAuthedTestRouter('/plants');
  render(ThePlants, { global: { plugins: [router] } });
};

const chooseSavedPlant = async (name: RegExp) => {
  const garden = within(screen.getByRole('region', { name: 'Garden plants' }));
  await fireEvent.click(garden.getByRole('button', { name: /Open saved plant list/ }));
  await fireEvent.mouseDown(garden.getByRole('option', { name }));
  await flushPromises();
};

it('creates a plant from catalog defaults', async () => {
  await renderPlants();

  expect(screen.getByRole('checkbox', { name: 'Edible' })).toBeChecked();
  await fireEvent.click(screen.getByRole('button', { name: 'Create' }));
  expect(usePlanStateStore().state.plants).toEqual([
    { id: expect.any(String), speciesId: 'apple', cultivarId: null },
  ]);
});

it('requires a new species selection when the cultivar search changes', async () => {
  await renderPlants();
  await fireEvent.click(screen.getByRole('button', { name: 'New custom cultivar' }));
  await flushPromises();
  await fireEvent.update(screen.getByLabelText('Cultivar name'), 'Summer gold');
  const species = screen.getByRole('combobox', { name: 'Catalog species' });
  const create = screen.getByRole('button', { name: 'Create' });
  await fireEvent.update(species, 'de');
  expect(screen.queryByRole('option', { name: /Apple/ })).not.toBeInTheDocument();
  await fireEvent.update(species, 'malus');
  await fireEvent.mouseDown(screen.getByRole('option', { name: /Apple/ }));
  expect(create).toBeEnabled();

  await fireEvent.update(species, '');
  await fireEvent.blur(species);
  expect(create).toBeDisabled();
  await fireEvent.update(species, 'basil');
  await fireEvent.keyDown(species, { key: 'Tab' });
  expect(create).toBeDisabled();
  await fireEvent.update(species, 'ocimum');
  await fireEvent.mouseDown(screen.getByRole('option', { name: /Basil/ }));
  await fireEvent.click(create);
  expect(usePlanStateStore().state.plants).toMatchObject([
    { speciesId: 'basil', cultivarId: null, cultivarOverride: { name: 'Summer gold' } },
  ]);
});

it('keeps edits on the active tab and unrelated undo until the plant is reselected', async () => {
  usePlanStateStore().state.plants = [
    { id: 'apple', speciesId: 'apple', cultivarId: 'fuji', profile: { spreadM: 2 } },
  ];
  useGardenStore().createGuild();
  await renderPlants();
  await chooseSavedPlant(/^Fuji /);
  const width = screen.getByLabelText('Mature width (m)');
  await fireEvent.update(width, '5');
  await fireEvent.click(screen.getByRole('link', { name: 'Plants' }));
  await flushPromises();
  expect(screen.getByLabelText('Mature width (m)')).toHaveValue(5);
  usePlanCommandHistory().undo();
  await flushPromises();
  expect(width).toHaveValue(5);

  await chooseSavedPlant(/^Fuji /);
  expect(width).toHaveValue(2);
});

it('keeps function, layer, name, and icon edits through save and reopen', async () => {
  usePlanStateStore().state.plants = [
    { id: 'hibiscus', speciesId: 'hibiscus', cultivarId: 'lord_baltimore' },
  ];
  await renderPlants();
  await chooseSavedPlant(/^Lord Baltimore /);

  const wildfire = screen.getByRole('checkbox', { name: 'Wildfire Suppressor' });
  const root = screen.getByRole('checkbox', { name: 'Root' });
  await fireEvent.click(wildfire);
  await fireEvent.update(
    screen.getByPlaceholderText('Uses catalog name if empty'),
    'Herb patch',
  );
  expect(wildfire).toBeChecked();
  await fireEvent.click(root);
  const picker = within(screen.getByRole('list', { name: 'Plant icons' }));
  expect(
    picker.getAllByRole('button').map((button) => button.getAttribute('aria-label')),
  ).toEqual(PLANT_ICON_IDS);

  const bouquet = picker.getByRole('button', { name: 'bouquet' });
  await fireEvent.click(bouquet);
  expect(bouquet).toHaveAttribute('aria-pressed', 'true');
  await fireEvent.click(screen.getByRole('button', { name: 'Apply changes' }));
  expect(usePlanStateStore().state.plants).toMatchObject([
    {
      speciesOverride: { iconId: 'bouquet' },
      cultivarOverride: { layers: ['herb', 'root'] },
    },
  ]);
  await fireEvent.click(screen.getByRole('button', { name: 'New from catalog' }));
  await flushPromises();
  await chooseSavedPlant(/^Lord Baltimore /);
  expect(screen.getByRole('combobox', { name: 'Saved garden plant' })).toHaveValue(
    'Herb patch, Lord Baltimore',
  );
  expect(wildfire).toBeChecked();
  expect(root).toBeChecked();
  expect(screen.getByRole('button', { name: 'bouquet', pressed: true })).toBeVisible();
});

it('restores each catalog field without keeping hidden species or cultivar overrides', async () => {
  const plan = usePlanStateStore().state;
  const catalog = { id: 'hibiscus', speciesId: 'hibiscus', cultivarId: 'lord_baltimore' };
  const customized = {
    ...catalog,
    speciesOverride: { name: 'Patio shrub', layers: ['shrub'], functions: [] },
    cultivarOverride: { name: 'Ruby', layers: [] },
    profile: {
      blooming: null,
      harvest: { start: 12, end: 2 },
      spreadM: 2,
      maturityYears: 3,
    },
  } satisfies UserPlant;
  plan.plants = [
    {
      ...customized,
      speciesOverride: { ...customized.speciesOverride, iconId: 'tree' },
      cultivarOverride: { ...customized.cultivarOverride, iconId: 'bouquet' },
    },
  ];
  await renderPlants();
  await chooseSavedPlant(/^Ruby /);

  const apply = screen.getByRole('button', { name: 'Apply changes' });
  const restore = async (field: string) => {
    await fireEvent.click(
      screen.getByRole('button', { name: 'Restore default ' + field }),
    );
  };
  await restore('icon');
  await fireEvent.click(apply);
  expect(plan.plants).toEqual([customized]);
  for (const field of [
    'species name',
    'cultivar name',
    'functions',
    'layers',
    'bloom months',
    'harvest months',
    'mature width',
    'years to maturity',
  ]) {
    await restore(field);
  }
  expect(screen.getByRole('checkbox', { name: 'Herb' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Shrub' })).not.toBeChecked();
  await fireEvent.update(
    screen.getByRole('combobox', { name: 'Catalog species and cultivar' }),
    'Cranberry',
  );
  await fireEvent.mouseDown(
    screen.getByRole('option', { name: 'Rose mallow Cranberry' }),
  );
  expect(screen.getByRole('checkbox', { name: 'Shrub' })).toBeChecked();
  await fireEvent.click(apply);
  expect(plan.plants).toEqual([{ ...catalog, cultivarId: 'cranberry' }]);
});

it('groups saved cultivars by species and selects the matching catalog value for editing', async () => {
  const thai = {
    id: 'thai',
    speciesId: 'basil',
    cultivarId: 'thai',
    speciesOverride: { name: 'Patio herb' },
  };
  const plan = usePlanStateStore().state;
  plan.guilds = ['Kitchen', 'Patio'].map((name) => ({
    id: name,
    name,
    path: [],
    mulchLevel: 1,
    plants: [gardenThing(name, thai.id)],
  }));
  plan.guilds[0].plants.push({ ...gardenThing('third', thai.id), placed: true });
  plan.plants = [
    thai,
    {
      id: 'basil',
      speciesId: 'basil',
      cultivarId: 'genovese',
      cultivarOverride: { name: ' ' },
    },
  ];
  await renderPlants();

  const garden = within(screen.getByRole('region', { name: 'Garden plants' }));
  const search = garden.getByRole('combobox', { name: 'Saved garden plant' });
  await fireEvent.update(search, 'Basil');
  const basil = within(garden.getByRole('group', { name: 'Basil (Ocimum basilicum)' }));
  const [genovese, patio] = basil.getAllByRole('option');
  expect(genovese).toHaveAccessibleName('Genovese 0 plants');
  expect(patio).toHaveAccessibleName('Patio herb, Thai 3 plants · Kitchen, Patio');
  await fireEvent.update(search, 'Basil kitchen');
  expect(basil.getAllByRole('option')).toEqual([patio]);
  await fireEvent.update(search, 'Genovese');
  await fireEvent.mouseDown(basil.getByRole('option'));
  await flushPromises();

  expect(
    screen.getByRole('combobox', { name: 'Catalog species and cultivar' }),
  ).toHaveDisplayValue(/Genovese/);

  await fireEvent.click(
    screen.getByRole('button', { name: 'Delete plant Basil, Genovese' }),
  );
  expect(usePlanStateStore().state.plants).toEqual([thai]);
});

it('distinguishes a species alias from a cultivar using the effective traits', async () => {
  usePlanStateStore().state.plants = [
    {
      id: 'alias',
      speciesId: 'hibiscus',
      cultivarId: null,
      speciesOverride: { name: 'Lord Baltimore' },
      profile: { spreadM: 1 },
    },
    {
      id: 'cultivar',
      speciesId: 'hibiscus',
      cultivarId: 'lord_baltimore',
      speciesOverride: { layers: ['shrub'] },
    },
  ];
  await renderPlants();
  await fireEvent.update(
    screen.getByRole('combobox', { name: 'Saved garden plant' }),
    'Lord',
  );
  const garden = within(screen.getByRole('region', { name: 'Garden plants' }));
  const [cultivar, alias] = within(garden.getByRole('listbox')).getAllByRole('option');
  expect(cultivar).toHaveAccessibleName(/^Hibiscus, Lord Baltimore · customized · herb /);
  expect(alias).toHaveAccessibleName(/^Lord Baltimore · customized · 1 m /);
});

it('allows edits and catalog selection for an unidentified plant', async () => {
  const plan = usePlanStateStore().state;
  const plant = { id: 'legacy', speciesId: 'unknown', cultivarId: null };
  plan.plants = [plant];
  await renderPlants();
  await chooseSavedPlant(/^Plant /);
  await fireEvent.click(screen.getByRole('checkbox', { name: 'Edible' }));
  const apply = screen.getByRole('button', { name: 'Apply changes' });
  await fireEvent.click(apply);
  expect(plan.plants).toEqual([{ ...plant, speciesOverride: { functions: ['edible'] } }]);
  await fireEvent.update(
    screen.getByRole('combobox', { name: 'Catalog species and cultivar' }),
    'Genovese',
  );
  await fireEvent.mouseDown(screen.getByRole('option', { name: 'Genovese' }));
  await fireEvent.click(apply);
  expect(plan.plants).toMatchObject([
    { id: plant.id, speciesId: 'basil', cultivarId: 'genovese' },
  ]);
});

it('explains why a placed plant cannot be deleted and keeps the plan savable', async () => {
  const plant = { id: 'basil', speciesId: 'basil', cultivarId: null };
  const plan = usePlanStateStore().state;
  plan.plants = [plant];
  plan.guilds = [
    {
      id: 'bed',
      name: 'Bed',
      path: [],
      mulchLevel: 1,
      plants: [{ ...gardenThing('instance', plant.id), nameOrCultivar: 'Basil' }],
    },
  ];
  const session = useGardenSessionStore();
  session.gardenId = 'garden';
  session.markSaved();
  await renderPlants();
  await chooseSavedPlant(/^Basil /);
  const button = screen.getByRole('button', { name: 'Delete plant Basil' });
  expect(button).toBeDisabled();
  expect(button).toHaveAttribute(
    'title',
    'Remove this plant from its guilds before deleting it.',
  );
  await fireEvent.click(button);
  plan.backgroundOpacity = 0.7;
  vi.mocked(gardensApi.updateGarden).mockResolvedValue(1);
  vi.mocked(gardensApi.listGardens).mockResolvedValue([]);
  await session.save();
  const [[id, saved]] = vi.mocked(gardensApi.updateGarden).mock.calls;
  expect(id).toBe('garden');
  expect(saved.plants).toEqual([plant]);
  expect(saved.guilds).toMatchObject([{ plants: [{ plantId: plant.id }] }]);
  expect(session.status).toBe('saved');
});

it('previews catalog defaults and keeps selected values only after confirmation', async () => {
  const plan = usePlanStateStore().state;
  const local = {
    id: 'local',
    speciesId: 'unknown',
    cultivarId: null,
    speciesOverride: { name: 'Hibiscuss', layers: ['shrub'], iconId: 'tree' },
    profile: { blooming: null, spreadM: 0.75, maturityYears: 4 },
  } satisfies UserPlant;
  plan.plants = [local];
  plan.guilds = [
    guildWithPlants('Bed', [{ ...gardenThing('one', local.id), matureSpreadM: 1 }]),
  ];
  await renderPlants();
  await chooseSavedPlant(/^Hibiscuss /);
  await fireEvent.click(screen.getByRole('button', { name: 'Use catalog entry' }));
  await fireEvent.click(screen.getByRole('button', { name: /Hibiscus \(default\)/ }));
  expect(screen.getByText('Jul–Sep')).toBeVisible();
  await fireEvent.click(screen.getByRole('checkbox', { name: 'Keep icon' }));
  await fireEvent.update(
    screen.getByRole('combobox', { name: 'Search catalog' }),
    'Baltimore',
  );
  expect(
    screen.queryByRole('button', { name: 'Confirm catalog link' }),
  ).not.toBeInTheDocument();
  await fireEvent.mouseDown(screen.getByRole('option', { name: /Lord Baltimore/ }));
  expect(screen.getByRole('checkbox', { name: 'Keep icon' })).not.toBeChecked();
  expect(screen.getByText('0.75 · Same as catalog')).toBeVisible();
  for (const field of ['species name', 'guild layers', 'bloom', 'mature width (m)']) {
    await fireEvent.click(screen.getByRole('checkbox', { name: 'Keep ' + field }));
  }
  expect(plan.plants).toEqual([local]);
  await fireEvent.click(screen.getByRole('button', { name: 'Confirm catalog link' }));
  expect(plan.plants).toEqual([
    {
      id: local.id,
      speciesId: 'hibiscus',
      cultivarId: 'lord_baltimore',
      speciesOverride: { name: 'Hibiscuss' },
      cultivarOverride: { layers: ['shrub'] },
      profile: { blooming: null, spreadM: 0.75 },
    },
  ]);
  expect(plan.guilds[0].plants).toMatchObject([{ matureSpreadM: 1 }]);
});

it('previews matching imported profiles and keeps nursery widths after a rename', async () => {
  const plan = usePlanStateStore().state;
  // The garden API accepts either an omitted cultivar ID or an explicit null.
  const first = JSON.parse('{"id":"first","speciesId":"basil"}');
  plan.plants = [
    {
      id: 'local',
      speciesId: 'missing',
      cultivarId: null,
      speciesOverride: { name: 'Local herb' },
    },
    first,
    { id: 'second', speciesId: 'basil', cultivarId: null },
  ];
  plan.guilds = ['first', 'second'].map((id, index) =>
    guildWithPlants(id, [{ ...gardenThing(id, id), matureSpreadM: 0.5 + index }]),
  );
  await renderPlants();
  await chooseSavedPlant(/^Local herb /);
  expect(screen.getByRole('button', { name: 'Apply changes' })).toBeEnabled();
  await fireEvent.click(screen.getByRole('button', { name: 'Use catalog entry' }));
  await fireEvent.update(
    screen.getByRole('combobox', { name: 'Search catalog' }),
    'basil',
  );
  await fireEvent.mouseDown(screen.getByRole('option', { name: 'Default' }));
  expect(
    screen.queryByText(/Changes affect only this saved plant/),
  ).not.toBeInTheDocument();
  expect(screen.getByText(/Combine 3 saved profiles into one/)).toHaveTextContent(
    'Combined total of 2 plants in 2 guilds. first, second',
  );
  await fireEvent.click(screen.getByRole('button', { name: 'Confirm catalog link' }));
  await flushPromises();
  expect(plan.plants).toEqual([first]);
  await fireEvent.update(
    screen.getByLabelText('Custom species name (optional)'),
    'Kitchen basil',
  );
  await fireEvent.click(screen.getByRole('button', { name: 'Apply changes' }));
  expect(plan.plants).toEqual([{ ...first, speciesOverride: { name: 'Kitchen basil' } }]);
  expect(plan.guilds).toMatchObject([
    { plants: [{ plantId: 'first', matureSpreadM: 0.5 }] },
    { plants: [{ plantId: 'first', matureSpreadM: 1.5 }] },
  ]);
});
