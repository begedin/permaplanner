import { usePlanStateStore } from '@/garden/usePlanStateStore';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/vue';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import * as gardenSharesApi from '@/api/gardenShares';

import PlanSessionPanel from './PlanSessionPanel.vue';
import type { GardenSharePayload } from '@/sharing/gardenShareExport';
import { createAuthedTestRouter } from '@/testing/authedTestSession';
import { gardenThing } from '@/testing/gardenThing';
import { useGardenSessionStore } from './useGardenSessionStore';
import { useAuthStore } from '@/auth/useAuthStore';

vi.mock('@/api/gardenShares');

const existingShare = {
  id: 'share-1',
  url: '/share/share-1',
  createdAt: '2026-06-15T10:00:00.000Z',
};

const existingShareHref = `${window.location.origin}${existingShare.url}`;

const writeText = vi.fn<typeof navigator.clipboard.writeText>();

beforeEach(() => {
  vi.clearAllMocks();
  setActivePinia(createPinia());
  writeText.mockResolvedValue();
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });
  vi.mocked(gardenSharesApi.listGardenShares).mockResolvedValue([existingShare]);
  vi.mocked(gardenSharesApi.revokeGardenShare).mockResolvedValue();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const renderPanel = async () => {
  const router = await createAuthedTestRouter();
  const session = useGardenSessionStore();
  session.gardenId = 'g1';
  session.gardenName = 'Backyard';
  return render(PlanSessionPanel, { global: { plugins: [router] } });
};

it('lists and revokes a share link for the active garden', async () => {
  await renderPanel();

  await waitFor(() => {
    expect(screen.getByRole('link', { name: existingShareHref })).toBeVisible();
  });
  expect(gardenSharesApi.listGardenShares).toHaveBeenCalledWith('g1');

  await fireEvent.click(
    screen.getByRole('button', { name: `Revoke share link ${existingShareHref}` }),
  );

  await waitFor(() => {
    expect(
      screen.queryByRole('link', { name: existingShareHref }),
    ).not.toBeInTheDocument();
  });
  expect(gardenSharesApi.revokeGardenShare).toHaveBeenCalledWith('g1', existingShare.id);
});

it('copies the current guild share JSON payload to the clipboard', async () => {
  usePlanStateStore().state.guilds = [
    {
      id: 'g1',
      name: 'Edge guild',
      path: [],
      mulchLevel: 3,
      observations: [
        { id: 'North', type: 'note', date: '2026-01-01', text: 'North bed' },
      ],
      plants: [
        {
          ...gardenThing('p1', 'basil'),
          nameOrCultivar: 'Thai Basil',
          growthPhase: 'young',
          vigor: 4,
        },
      ],
    },
  ];

  await renderPanel();

  await fireEvent.click(screen.getByRole('button', { name: 'Copy JSON' }));

  await waitFor(() => {
    expect(writeText).toHaveBeenCalledTimes(1);
  });

  const copied: GardenSharePayload = JSON.parse(String(writeText.mock.lastCall?.[0]));

  expect(copied).toMatchObject({
    gardenName: 'Backyard',
    guilds: usePlanStateStore().state.guilds,
    summary: expect.stringContaining('Edge guild'),
  });
  expect(copied.summary).toContain('Thai Basil');
});

it.each([
  ['HTML', existingShareHref],
  ['JSON', `${existingShareHref}.json`],
])('copies the %s share link to the clipboard', async (kind, href) => {
  await renderPanel();

  await fireEvent.click(
    await screen.findByRole('button', { name: `Copy ${kind} share link ${href}` }),
  );

  await waitFor(() => expect(writeText).toHaveBeenCalledExactlyOnceWith(href));
});

it('cancels sign out before changing the session when unsaved changes are kept', async () => {
  await renderPanel();
  const logout = vi.spyOn(useAuthStore(), 'logout').mockResolvedValue();
  useGardenSessionStore().markSaved();
  usePlanStateStore().state.backgroundOpacity = 0.7;
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);

  await fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));

  expect(confirm).toHaveBeenCalledWith('You have unsaved changes. Leave without saving?');
  expect(logout).not.toHaveBeenCalled();
  expect(useGardenSessionStore().gardenId).toBe('g1');
});

it('allows revoking another link while the first request is pending', async () => {
  const other = { ...existingShare, id: 'share-2', url: '/share/share-2' };
  vi.mocked(gardenSharesApi.listGardenShares).mockResolvedValue([existingShare, other]);
  const pending = Promise.withResolvers<void>();
  vi.mocked(gardenSharesApi.revokeGardenShare).mockReturnValue(pending.promise);
  await renderPanel();
  const first = await screen.findByRole('button', {
    name: `Revoke share link ${existingShareHref}`,
  });
  await fireEvent.click(first);
  expect(first).toBeDisabled();
  const second = screen.getByRole('button', {
    name: `Revoke share link ${window.location.origin}${other.url}`,
  });
  expect(second).toBeEnabled();
  await fireEvent.click(second);
  expect(gardenSharesApi.revokeGardenShare).toHaveBeenCalledWith('g1', other.id);
  expect(second).toBeDisabled();
  pending.resolve();
  await waitFor(() =>
    expect(screen.queryByRole('list', { name: 'Share links' })).not.toBeInTheDocument(),
  );
});
