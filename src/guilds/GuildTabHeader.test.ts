import { usePlanStateStore } from '@/garden/usePlanStateStore';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/vue';
import { flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setActivePinia } from 'pinia';
import { createTestingPinia } from '@pinia/testing';
import { createMemoryHistory } from 'vue-router';

import GuildTabHeader from './GuildTabHeader.vue';
import { createAppRouter } from '@/router';
import { createAuthedTestRouter } from '@/testing/authedTestSession';
import { useGardenSessionStore } from '@/session/useGardenSessionStore';
import * as gardensApi from '@/api/gardens';
import { usePlanCommandHistory } from '@/garden/usePlanCommandHistory';

beforeEach(async () => {
  setActivePinia(createTestingPinia({ createSpy: vi.fn, stubActions: false }));
});

afterEach(() => {
  cleanup();
  vi.mocked(gardensApi.updateGarden).mockReset();
});

const renderHeader = async () => {
  const router = createAppRouter(createMemoryHistory());
  await router.push('/guilds');
  await router.isReady();
  return render(GuildTabHeader, {
    props: { searchQuery: '' },
    global: { plugins: [router] },
  });
};

it('disables undo and redo when the command stacks are empty', async () => {
  await renderHeader();

  expect(screen.getByRole('button', { name: 'Undo' }).hasAttribute('disabled')).toBe(
    true,
  );
  expect(screen.getByRole('button', { name: 'Redo' }).hasAttribute('disabled')).toBe(
    true,
  );
});

it('enables undo after an edit and redo after undo', async () => {
  await renderHeader();
  const history = usePlanCommandHistory();

  history.runMutation(() => {
    usePlanStateStore().state.guilds = [
      { id: 'g1', name: 'Bed', path: [], plants: [], mulchLevel: 1 },
    ];
  });
  await flushPromises();
  expect(screen.getByRole('button', { name: 'Undo' }).hasAttribute('disabled')).toBe(
    false,
  );
  expect(screen.getByRole('button', { name: 'Redo' }).hasAttribute('disabled')).toBe(
    true,
  );

  await fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
  await flushPromises();

  expect(screen.getByRole('button', { name: 'Undo' }).hasAttribute('disabled')).toBe(
    true,
  );
  expect(screen.getByRole('button', { name: 'Redo' }).hasAttribute('disabled')).toBe(
    false,
  );
});

it('shows the guild actions in order and enables Save only for unsaved changes', async () => {
  const router = await createAuthedTestRouter();
  useGardenSessionStore().gardenId = 'g1';
  useGardenSessionStore().markSaved();
  vi.mocked(gardensApi.updateGarden).mockResolvedValue(1);
  render(GuildTabHeader, { global: { plugins: [router] } });

  expect(
    within(screen.getByRole('group', { name: 'Guild actions' }))
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label') ?? button.textContent?.trim()),
  ).toEqual(['Add guild', 'Undo', 'Redo', 'Save']);
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  await fireEvent.click(screen.getByRole('button', { name: 'Add guild' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled());
  await fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled(),
  );
  await fireEvent.click(screen.getByRole('button', { name: 'Redo' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled(),
  );
  expect(gardensApi.updateGarden).toHaveBeenCalledTimes(1);
});
