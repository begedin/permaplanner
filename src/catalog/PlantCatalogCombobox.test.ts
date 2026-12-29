import '@/testing/vitestPlantCatalog';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/vue';
import { afterEach, expect, it, vi } from 'vitest';

import {
  buildGardenPicks,
  catalogGroups,
  catalogPick,
  defaultCatalogPick,
  type PlantPickGroup,
} from './catalogPlantPick';
import { resolveUserPlant } from './resolvePlant';
import PlantCatalogCombobox from './PlantCatalogCombobox.vue';

afterEach(cleanup);

const openList = async (groups: PlantPickGroup[] = catalogGroups) => {
  const wrapper = render(PlantCatalogCombobox, {
    props: { groups, modelValue: defaultCatalogPick },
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

it('groups cultivars by species and filters by Latin and common names', async () => {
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
  expect(wrapper.getByRole('option')).toHaveTextContent('Fuji');
});

it('clears the search query when modelValue changes', async () => {
  const wrapper = await openList();
  await fireEvent.update(wrapper.getByRole('combobox'), 'comfrey');
  await waitFor(() => {
    expect(wrapper.getByText(/Comfrey/)).toBeVisible();
  });

  const next = catalogPick('comfrey', null)!;
  await wrapper.rerender({ modelValue: next });

  await waitFor(() => {
    expect(wrapper.getByRole('combobox')).toHaveValue(next.inputLabel);
    expect(wrapper.getByText(/Apple/)).toBeVisible();
  });
});
