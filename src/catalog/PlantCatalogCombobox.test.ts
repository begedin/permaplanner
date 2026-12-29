import '@/testing/vitestPlantCatalog';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/vue';
import { afterEach, expect, it, vi } from 'vitest';

import {
  buildGardenPicks,
  catalogGroups,
  defaultCatalogPick,
  type PlantPick,
  type PlantPickGroup,
} from './catalogPlantPick';
import { resolveUserPlant } from './resolvePlant';
import PlantCatalogCombobox from './PlantCatalogCombobox.vue';

afterEach(cleanup);

const openList = async (groups: PlantPickGroup[] = catalogGroups) => {
  const wrapper = render(PlantCatalogCombobox, {
    props: {
      groups,
      modelValue: defaultCatalogPick,
      search: '',
      'onUpdate:search': (search: string) => wrapper.rerender({ search }),
      'onUpdate:modelValue': (modelValue: PlantPick | null) =>
        wrapper.rerender({ modelValue, search: '' }),
    },
  });
  await fireEvent.click(await wrapper.findByRole('button', { name: /Open plant list/ }));
  return wrapper;
};

it('shows the supplied label and placeholder without selecting a plant', async () => {
  const onUpdate = vi.fn();
  const wrapper = render(PlantCatalogCombobox, {
    props: {
      groups: catalogGroups,
      modelValue: null,
      search: '',
      'onUpdate:modelValue': onUpdate,
      label: 'Pick a plant',
      placeholder: 'Type to filter…',
    },
  });
  await waitFor(() => {
    expect(wrapper.getByText('Pick a plant')).toBeVisible();
    expect(wrapper.getByPlaceholderText('Type to filter…')).toBeVisible();
  });
  expect(onUpdate).not.toHaveBeenCalled();
});

it('searches plant names without matching the Your garden heading', async () => {
  const plant = {
    id: 'p',
    speciesId: 'unknown',
    cultivarId: null,
    speciesOverride: { name: 'Winter shrub' },
  };
  const { guildGroups } = buildGardenPicks(
    [plant],
    () => resolveUserPlant(plant),
    new Map(),
  );
  const wrapper = await openList(guildGroups);
  const input = wrapper.getByRole('combobox');
  await fireEvent.update(input, 'winter');
  expect(wrapper.getByRole('option', { name: 'Winter shrub' })).toBeVisible();
  await fireEvent.update(input, 'garden');
  expect(wrapper.getByText('No matches')).toBeVisible();
});

it('groups cultivars by species and clears the name filter after selection', async () => {
  const wrapper = await openList();
  await waitFor(() => {
    const apple = wrapper.getByRole('group', { name: 'Apple (Malus domestica)' });
    const honeycrisp = wrapper.getByRole('option', { name: 'Honeycrisp' });
    expect(apple).toContainElement(honeycrisp);
    expect(honeycrisp).toBeVisible();
  });
  const input = wrapper.getByRole('combobox');
  await fireEvent.update(input, 'malus domestica');
  await waitFor(() => {
    expect(wrapper.getByText(/Apple/)).toBeVisible();
    expect(wrapper.queryByText(/Comfrey/)).not.toBeInTheDocument();
  });
  await fireEvent.update(input, 'apple fuji');
  const fuji = wrapper.getByRole('option');
  expect(fuji).toHaveAccessibleName('Fuji');
  await fireEvent.mouseDown(fuji);
  expect(input).toHaveValue('Apple (Malus domestica) — Fuji');
  await fireEvent.click(wrapper.getByRole('button', { name: /Open plant list/ }));
  await waitFor(() => {
    expect(wrapper.getByText(/Comfrey/)).toBeVisible();
  });
});
