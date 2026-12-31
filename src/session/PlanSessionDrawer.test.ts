import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/vue';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import PlanSessionDrawer from './PlanSessionDrawer.vue';
import { useBackgroundImageStore } from '@/map/useBackgroundImageStore';
import { useGardenSessionStore } from './useGardenSessionStore';
import { createAuthedTestRouter } from '@/testing/authedTestSession';

beforeEach(() => {
  setActivePinia(createPinia());
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const renderDrawer = async () => {
  const router = await createAuthedTestRouter();
  return render(PlanSessionDrawer, {
    props: { open: true },
    global: { plugins: [router] },
  });
};

it('shows plan actions when open', async () => {
  await renderDrawer();

  await waitFor(() => {
    expect(screen.getByRole('dialog', { name: 'Plan' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Import JSON' })).toBeVisible();
    expect(screen.getByRole('link', { name: /€5 tip on Patreon/ })).toMatchObject({
      href: 'https://www.patreon.com/begedin/posts/tip-jar-seedling-180003763',
      target: '_blank',
      rel: 'noopener noreferrer',
    });
  });
});

it.each(['Close', 'Close plan menu'])('closes when clicking "%s"', async (name) => {
  const { emitted } = await renderDrawer();

  await fireEvent.click(await screen.findByRole('button', { name }));

  expect(emitted()['update:open']).toEqual([[false]]);
});

it('shows unsaved changes even when share links fail to load', async () => {
  vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Cannot load share links'));
  const session = useGardenSessionStore();
  session.gardenId = 'g1';
  session.gardenName = 'plan.json';
  session.markSaved();
  useBackgroundImageStore().setOpacity(0.7);

  await renderDrawer();

  await waitFor(() => {
    expect(screen.getByRole('alert')).toHaveTextContent('Cannot load share links');
    expect(screen.getByRole('status')).toHaveTextContent('Unsaved changes');
  });
});
