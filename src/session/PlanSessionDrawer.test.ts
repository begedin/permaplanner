import { usePlanStateStore } from '@/garden/usePlanStateStore';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/vue';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setActivePinia } from 'pinia';
import { createTestingPinia } from '@pinia/testing';
import { createRouter, createWebHistory } from 'vue-router';

import * as gardensApi from '@/api/gardens';

import PlanSessionDrawer from './PlanSessionDrawer.vue';
import { usePlanCommandHistory } from '@/garden/usePlanCommandHistory';
import { useGardenSessionStore } from './useGardenSessionStore';
import { seedAuthedTestSession } from '@/testing/authedTestSession';

import { routeNames } from '@/router';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: { template: '<div />' } },
    { path: '/privacy', name: routeNames.privacy, component: { template: '<div />' } },
    { path: '/import', name: routeNames.import, component: { template: '<div />' } },
  ],
});

beforeEach(async () => {
  setActivePinia(createTestingPinia({ createSpy: vi.fn, stubActions: false }));
  seedAuthedTestSession();
  await router.push('/');
  await router.isReady();
});

afterEach(() => cleanup());

const renderDrawer = (props: { open: boolean }) =>
  render(PlanSessionDrawer, {
    props,
    global: { plugins: [router] },
  });

it('shows plan actions when open', async () => {
  renderDrawer({ open: true });

  await waitFor(() => {
    expect(screen.getByRole('dialog', { name: 'Plan' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Import JSON' })).toBeVisible();
  });
});

it('closes from the header close button', async () => {
  const { emitted } = renderDrawer({ open: true });

  await fireEvent.click(await screen.findByRole('button', { name: 'Close' }));

  expect(emitted()['update:open']).toEqual([[false]]);
});

it('closes when the backdrop is clicked', async () => {
  const { emitted } = renderDrawer({ open: true });

  await fireEvent.click(await screen.findByLabelText('Close plan menu'));

  expect(emitted()['update:open']).toEqual([[false]]);
});

it('shows unsaved indicator inside the drawer when there are changes', async () => {
  vi.mocked(gardensApi.updateGarden).mockImplementation(() => new Promise(() => {}));

  useGardenSessionStore().gardenId = 'g1';
  useGardenSessionStore().gardenName = 'plan.json';
  useGardenSessionStore().markSaved();
  usePlanCommandHistory().runMutation(() => {
    usePlanStateStore().state.plants.push({
      id: 'p1',
      speciesId: 'comfrey',
      cultivarId: null,
    });
  });

  renderDrawer({ open: true });

  await waitFor(() => {
    expect(screen.getByRole('status')).toHaveTextContent('Unsaved changes');
  });
});
