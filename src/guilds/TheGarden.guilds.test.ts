import { usePlanStateStore } from '@/garden/usePlanStateStore';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/vue';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { setActivePinia } from 'pinia';
import { createTestingPinia } from '@pinia/testing';

import { RouterView } from 'vue-router';
import { createAuthedTestRouter } from '@/testing/authedTestSession';
import { routeNames, routeParam } from '@/router';
import { useGardenStore } from '@/garden/useGardenStore';
import { useGuildHover } from './useGuildHover';
import { resetGuildSearch } from './useGuildSearch';

beforeEach(() => {
  setActivePinia(createTestingPinia({ createSpy: vi.fn, stubActions: false }));
  resetGuildSearch();
  useGuildHover().clearHover();
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const seedGuilds = async (initialPath = '/guilds') => {
  const router = await createAuthedTestRouter(initialPath);
  const store = useGardenStore();
  usePlanStateStore().state.guilds = [
    { id: 'a', name: 'Alpha guild', plants: [], path: [], mulchLevel: 1 },
    { id: 'b', name: 'Beta guild', plants: [], path: [], mulchLevel: 1 },
  ];
  await router.push(initialPath);
  await router.isReady();
  return { router, store };
};

it('shows the guild list beside the map when none is selected', async () => {
  const { router } = await seedGuilds();
  render(RouterView, { global: { plugins: [router] } });

  await waitFor(() => {
    expect(screen.getByRole('article', { name: 'Alpha guild' })).toBeVisible();
    expect(screen.getByRole('article', { name: 'Beta guild' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Guilds', level: 1 })).toBeVisible();
  });
  expect(screen.getByRole('region', { name: 'Aerial map' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
});

it('scrolls to the selected guild when opening the guilds tab with a selection', async () => {
  const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
  const { router } = await seedGuilds('/guilds/b');
  render(RouterView, { global: { plugins: [router] } });
  await flushPromises();

  expect(scrollIntoView).toHaveBeenCalledWith({
    block: 'nearest',
    behavior: 'smooth',
  });
});

it('scrolls to another guild selected from the list', async () => {
  const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
  const { router } = await seedGuilds();
  render(RouterView, { global: { plugins: [router] } });
  await flushPromises();
  scrollIntoView.mockClear();

  await fireEvent.click(await screen.findByRole('article', { name: 'Beta guild' }));
  await flushPromises();

  expect(scrollIntoView).toHaveBeenCalledWith({
    block: 'nearest',
    behavior: 'smooth',
  });
});

it('selects a guild from the list and shows full details', async () => {
  const { router } = await seedGuilds();
  render(RouterView, { global: { plugins: [router] } });

  await fireEvent.click(await screen.findByRole('article', { name: 'Beta guild' }));
  await flushPromises();
  await router.isReady();

  expect(routeParam(router.currentRoute.value.params, 'guildId')).toBe('b');
  await waitFor(() => {
    expect(screen.getByRole('button', { name: 'Delete' })).toBeVisible();
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' }).textContent).toContain(
      'Beta guild',
    );
    expect(screen.getByRole('button', { name: 'Deselect guild, Guilds' })).toBeVisible();
  });
});

it('deselects when the page title is clicked', async () => {
  const { router } = await seedGuilds('/guilds/a');
  const { hoveredId } = useGuildHover();
  render(RouterView, { global: { plugins: [router] } });

  await fireEvent.click(
    await screen.findByRole('button', { name: 'Deselect guild, Guilds' }),
  );
  await flushPromises();
  await router.isReady();

  expect(router.currentRoute.value.name).toBe(routeNames.guilds);
  expect(routeParam(router.currentRoute.value.params, 'guildId')).toBeUndefined();
  expect(hoveredId.value).toBeUndefined();
  await waitFor(() => {
    expect(screen.getByRole('heading', { name: 'Guilds', level: 1 })).toBeVisible();
  });
});

it('filters guilds by search query', async () => {
  const { router } = await seedGuilds();
  render(RouterView, { global: { plugins: [router] } });

  await fireEvent.update(
    screen.getByRole('searchbox', { name: 'Search guilds' }),
    'Beta',
  );

  await waitFor(() => {
    expect(screen.getByRole('article', { name: 'Beta guild' })).toBeVisible();
    expect(
      screen.queryByRole('article', { name: 'Alpha guild' }),
    ).not.toBeInTheDocument();
  });
});

it('shows a message when search matches no guilds', async () => {
  const { router } = await seedGuilds();
  render(RouterView, { global: { plugins: [router] } });

  await fireEvent.update(
    screen.getByRole('searchbox', { name: 'Search guilds' }),
    'zzzz',
  );

  await waitFor(() => {
    expect(screen.getByText('No guilds match “zzzz”.')).toBeVisible();
    expect(
      screen.queryByRole('article', { name: 'Alpha guild' }),
    ).not.toBeInTheDocument();
  });
});

it('focuses search on Cmd+F and /', async () => {
  const { router } = await seedGuilds();
  render(RouterView, { global: { plugins: [router] } });
  const search = screen.getByRole('searchbox', { name: 'Search guilds' });

  document.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'f', metaKey: true, bubbles: true }),
  );
  expect(document.activeElement).toBe(search);

  (document.activeElement as HTMLElement).blur();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));
  expect(document.activeElement).toBe(search);
});

it('focuses search on Ctrl+F', async () => {
  const { router } = await seedGuilds();
  render(RouterView, { global: { plugins: [router] } });
  const search = screen.getByRole('searchbox', { name: 'Search guilds' });

  document.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true }),
  );
  expect(document.activeElement).toBe(search);
});

it('does not steal focus for / when typing in another input', async () => {
  const { router } = await seedGuilds('/guilds/a');
  render(RouterView, { global: { plugins: [router] } });
  const nameInput = screen.getByDisplayValue('Alpha guild');
  nameInput.focus();

  document.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));

  expect(document.activeElement).toBe(nameInput);
});

it('highlights matched text in guild list results', async () => {
  const { router } = await seedGuilds();
  const { container } = render(RouterView, { global: { plugins: [router] } });

  await fireEvent.update(
    screen.getByRole('searchbox', { name: 'Search guilds' }),
    'Beta',
  );

  expect(container.querySelector('mark.search-highlight')?.textContent).toBe('Beta');
});

it('add guild navigates with the new guild in the route', async () => {
  const router = await createAuthedTestRouter('/guilds');
  render(RouterView, { global: { plugins: [router] } });

  await fireEvent.click(await screen.findByRole('button', { name: 'Add guild' }));
  await flushPromises();
  await router.isReady();

  expect(router.currentRoute.value.name).toBe(routeNames.guildsDetail);
  expect(routeParam(router.currentRoute.value.params, 'guildId')).toBe(
    usePlanStateStore().state.guilds[0]!.id,
  );
  await waitFor(() => {
    expect(screen.getByRole('button', { name: 'Delete' })).toBeVisible();
  });
});

it('selects a merge source, confirms the target, and opens the merged guild', async () => {
  const { router } = await seedGuilds();
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  render(RouterView, { global: { plugins: [router] } });
  await fireEvent.click(
    within(screen.getByRole('article', { name: 'Alpha guild' })).getByRole('button', {
      name: 'Merge with',
    }),
  );
  await waitFor(() => {
    expect(screen.getByRole('button', { name: 'Cancel merge' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('article', { name: 'Alpha guild' })).toHaveClass('ring-2');
    expect(screen.getByRole('status')).toHaveTextContent('Select another guild');
  });
  expect(routeParam(router.currentRoute.value.params, 'guildId')).toBeUndefined();
  await fireEvent.click(screen.getByRole('article', { name: 'Alpha guild' }));
  expect(confirm).not.toHaveBeenCalled();
  await fireEvent.click(screen.getByRole('article', { name: 'Beta guild' }));
  expect(confirm).toHaveBeenCalledWith(
    expect.stringContaining('Merge “Alpha guild” with “Beta guild”?'),
  );
  expect(usePlanStateStore().state.guilds).toMatchObject([{ id: 'a' }, { id: 'b' }]);
  confirm.mockReturnValue(true);
  await fireEvent.keyDown(screen.getByRole('article', { name: 'Beta guild' }), {
    key: 'Enter',
  });
  await waitFor(() => {
    expect(
      within(screen.getByRole('complementary', { name: 'Guild list' })).getByRole(
        'article',
        { name: 'Alpha guild + Beta guild' },
      ),
    ).toBeVisible();
    expect(screen.queryByRole('article', { name: 'Beta guild' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Cancel merge' }),
    ).not.toBeInTheDocument();
  });
  await flushPromises();
  expect(routeParam(router.currentRoute.value.params, 'guildId')).toBe('a');
});

it('cancels merge selection without modifying either guild', async () => {
  const { router } = await seedGuilds();
  render(RouterView, { global: { plugins: [router] } });
  const source = screen.getByRole('article', { name: 'Alpha guild' });
  await fireEvent.click(within(source).getByRole('button', { name: 'Merge with' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Cancel merge' }));
  await fireEvent.click(within(source).getByRole('button', { name: 'Merge with' }));
  await fireEvent.keyDown(window, { key: 'Escape' });
  await waitFor(() =>
    expect(
      screen.queryByRole('button', { name: 'Cancel merge' }),
    ).not.toBeInTheDocument(),
  );
  expect(usePlanStateStore().state.guilds).toMatchObject([{ id: 'a' }, { id: 'b' }]);
});
