import {
  addPlantToGuild,
  collectBrowserErrors,
  createNewPlanThroughGate,
  openNavTab,
} from './helpers';
import {
  createGrannySmiths,
  createLayoutPlant,
  importLayoutGarden,
  layoutTest,
} from './fixtures/guildLayout';
import { expect, test } from './test';

test.use({ hasTouch: true });

test('opens a saved cultivar from its species group', async ({ page }) => {
  await createNewPlanThroughGate(page);
  const errors = collectBrowserErrors(page);
  await openNavTab(page, 'Plants');
  const create = page.getByRole('button', { name: 'Create', exact: true });
  await create.click();
  await expect(page.getByRole('button', { name: 'Apply changes' })).toBeVisible();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(create).toBeVisible();
  const catalog = page.getByRole('combobox', { name: 'Catalog species and cultivar' });
  await catalog.fill('Genovese');
  await page.getByRole('option', { name: 'Genovese' }).click();
  const name = page.getByPlaceholder('Uses catalog name if empty');
  await name.fill('Sweet basil');
  await page.setViewportSize({ width: 820, height: 1100 });
  await expect(page.getByRole('button', { name: /Back to garden plants/ })).toBeVisible();
  await expect(catalog).toHaveValue(/Genovese/);
  await expect(name).toHaveValue('Sweet basil');
  await page.setViewportSize({ width: 1100, height: 820 });
  await create.click();
  const saved = page.getByRole('combobox', { name: 'Saved garden plant' });
  await expect(saved).toHaveValue('Sweet basil, Genovese');
  await page.getByRole('button', { name: 'New from catalog' }).click();
  await catalog.fill('Honeycrisp');
  await page.getByRole('option', { name: 'Honeycrisp' }).click();
  await create.click();
  await saved.fill('Ocimum');
  await page
    .getByRole('group', { name: /Sweet basil/ })
    .getByRole('option', { name: 'Genovese' })
    .click();
  await expect(catalog).toHaveValue(/Genovese/);
  await expect(saved).toBeFocused();
  const remove = page.getByRole('button', { name: 'Delete plant Sweet basil, Genovese' });
  for (const action of ['click', 'tap']) {
    await saved.fill('Honeycrisp');
    await expect(remove).toBeDisabled();
    const box = await remove.boundingBox();
    if (!box) throw new Error('Missing delete button');
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    if (action === 'click') await page.mouse.click(x, y);
    else await page.touchscreen.tap(x, y);
    await expect(saved).toHaveValue('Sweet basil, Genovese');
    await expect(remove).toBeEnabled();
  }
  await saved.fill('Honeycrisp');
  const status = page.getByRole('combobox', { name: 'Catalog status' });
  await status.focus();
  await status.selectOption('customized');
  await expect(saved).toHaveValue('Honeycrisp');
  await expect(remove).toBeDisabled();
  await page.getByRole('button', { name: 'Open saved plant list' }).click();
  await expect(page.getByText('No matches', { exact: true })).toBeVisible();
  await saved.press('Escape');
  await expect(saved).toHaveValue('Sweet basil, Genovese');
  await page.getByRole('button', { name: 'Open saved plant list' }).click();
  await expect(page.getByRole('option', { name: 'Genovese' })).toBeVisible();
  await expect(remove).toBeDisabled();
  await page.setViewportSize({ width: 820, height: 1100 });
  await expect(saved).toBeHidden();
  await expect(remove).toBeEnabled();
  await page.setViewportSize({ width: 1100, height: 820 });
  await expect(saved).toBeVisible();
  await expect(remove).toBeEnabled();
  await page.getByRole('button', { name: 'New from catalog' }).click();
  await expect(saved).toHaveValue('Ocimum');
  await saved.fill('Sweet basil, Genovese');
  await expect(page.getByRole('listbox').getByRole('option')).toHaveAccessibleName(
    'Genovese 0 plants',
  );
  expect(errors).toEqual([]);
});

test('creates a custom species on a phone and reuses it in a guild', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createNewPlanThroughGate(page);
  const errors = collectBrowserErrors(page);
  await openNavTab(page, 'Plants');
  await page.getByRole('button', { name: 'New custom species' }).click();
  await page.getByLabel('Species name', { exact: true }).fill('Winter shrub');
  await page
    .getByRole('combobox', { name: 'Bloom start' })
    .selectOption({ label: 'Dec' });
  await page.getByRole('combobox', { name: 'Bloom end' }).selectOption({ label: 'Feb' });
  const width = page.getByLabel('Mature width (m)');
  await width.fill('-1');
  const maturity = page.getByLabel('Years to maturity');
  await maturity.pressSequentially('1.05');
  await expect(width).toHaveValue('-1');
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(width).toBeFocused();
  await width.fill('0');
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(width).toBeFocused();
  await width.clear();
  await width.pressSequentially('0.0005');
  await page.getByRole('button', { name: 'Create' }).click();
  await openNavTab(page, 'Guilds');
  await page.getByRole('button', { name: 'Add guild' }).click();
  await addPlantToGuild(page, 'Winter shrub', 'Winter shrub');
  await expect(page.getByText('Bloom Dec–Feb')).toBeVisible();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByRole('button', { name: 'Plan', exact: true }).waitFor();
  await page.reload();
  await openNavTab(page, 'Plants');
  await page.getByRole('combobox', { name: 'Catalog status' }).selectOption('custom');
  await page.getByRole('combobox', { name: 'Saved garden plant' }).fill('winter');
  await page.getByRole('option', { name: 'Winter shrub' }).click();
  await expect(width).toHaveValue('0.0005');
  await expect(maturity).toHaveValue('1.05');
  expect(errors).toEqual([]);
});

layoutTest(
  'distinguishes saved profiles of the same cultivar in Plants and Guilds',
  async ({ page }) => {
    const apples = [2, 5, undefined, undefined].map((spreadM, index) =>
      createLayoutPlant(
        {
          id: 'apple-' + index,
          speciesId: 'apple',
          cultivarId: 'fuji',
          profile: spreadM ? { spreadM } : undefined,
        },
        'Fuji',
        { x: 10 + index * 20, y: 10, diameter: 10 },
      ),
    );
    await importLayoutGarden(page, apples);
    await openNavTab(page, 'Plants');
    await page.getByRole('combobox', { name: 'Saved garden plant' }).fill('Fuji');
    const list = page.getByRole('listbox');
    await expect(list.getByRole('option')).toHaveText(
      [
        'Fuji · catalog',
        'Fuji · catalog #2',
        'Fuji · customized · 2 m',
        'Fuji · customized · 5 m',
      ].map((label) => label + ' 1 plant · Orchard'),
      { useInnerText: true },
    );
    await page.keyboard.press('Escape');
    await page
      .getByRole('combobox', { name: 'Catalog status' })
      .selectOption('customized');
    await page.getByRole('button', { name: 'Open saved plant list' }).click();
    await expect(list.getByRole('option')).toHaveCount(2);
    await list.getByRole('option', { name: /5 m/ }).click();
    await expect(page.getByLabel('Mature width (m)')).toHaveValue('5');
    await page.getByRole('link', { name: 'Orchard' }).click();
    await page.getByRole('button', { name: 'Add plant to guild' }).click();
    await page.getByRole('combobox', { name: 'Species and cultivar' }).fill('Fuji');
    await expect(list.getByRole('option')).toHaveText([
      /Fuji · catalog #2$/,
      /Fuji · customized · 2 m$/,
      /Fuji · customized · 5 m$/,
      'Fuji',
    ]);
    await list.getByRole('option', { name: /2 m/ }).click();
    await page.getByRole('button', { name: 'Add to guild' }).click();
    await expect(page.getByText(/Fuji \(2\)/)).toBeVisible();
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 844 });
      for (const spread of [2, 5]) {
        const detail = page.getByText(`customized · ${spread} m`, { exact: true });
        await expect(detail).toBeVisible();
        expect(await detail.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
          true,
        );
      }
    }
  },
);

layoutTest(
  'keeps later plants reachable with Forward after deletion',
  async ({ page }) => {
    await importLayoutGarden(page, [createGrannySmiths()]);
    await openNavTab(page, 'Plants');
    await page.getByRole('button', { name: 'New custom species' }).click();
    await page.getByLabel('Species name', { exact: true }).fill('Winter shrub');
    await page.getByRole('button', { name: 'Create', exact: true }).click();
    const search = page.getByRole('combobox', { name: 'Saved garden plant' });
    await expect(search).toHaveValue('Winter shrub');
    await search.fill('Granny Smith');
    await page.getByRole('option', { name: /Granny Smith/ }).click();
    const orchard = page.getByRole('link', { name: 'Orchard' });
    await expect(orchard).toBeVisible();

    await page.goBack();
    await page.getByRole('button', { name: 'Delete plant Winter shrub' }).click();
    await expect(page).toHaveURL(/\/plants$/);
    await page.goForward();
    await expect(page).toHaveURL(/\/plants$/);
    await page.goForward();
    await expect(orchard).toBeVisible();
  },
);

layoutTest(
  'returns to a filtered inventory from plant and guild details on a phone',
  async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const apples = createGrannySmiths();
    const [first, second] = apples.individuals;
    first.vigor = 4;
    first.growthPhase = 'producing';
    first.observations = [
      { id: 'new', date: '2026-03-20', type: 'care', text: 'Pruned branches' },
      ...(first.observations ?? []),
    ];
    delete second.observations;
    await importLayoutGarden(page, [apples]);
    await page.goto('/guilds/unmapped');
    await addPlantToGuild(page, 'Granny Smith', 'Granny Smith');
    await openNavTab(page, 'Plants');
    const guild = page.getByRole('combobox', { name: 'Guild', exact: true });
    const status = page.getByRole('combobox', { name: 'Catalog status' });
    const search = page.getByRole('combobox', { name: 'Saved garden plant' });
    await guild.selectOption({ label: 'Other guild' });
    await search.fill('smith');
    await expect(page.getByText('No matches', { exact: true })).toBeVisible();
    await guild.selectOption({ label: 'Orchard' });
    await search.fill('smith orchard');
    const option = page.getByRole('option', {
      name: 'Granny Smith 3 plants · Orchard, Unmapped guild',
    });
    await status.click();
    await expect(search).toHaveValue('smith orchard');
    await page.keyboard.press('Escape');
    await status.selectOption({ label: 'Catalog' });
    const create = page.getByRole('button', { name: 'Create', exact: true });
    await page.setViewportSize({ width: 1100, height: 820 });
    await expect(create).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(create).toBeHidden();
    await expect(search).toHaveValue('smith orchard');
    await page.getByRole('button', { name: 'Open saved plant list' }).tap();
    await option.tap();
    await expect(search).toBeHidden();
    const orchard = page.getByRole('region', { name: 'Orchard' });
    await expect(orchard.getByRole('listitem')).toHaveText([
      /#1 · Healthy · Producing.*2026-03-20 · Care · Pruned branches/,
      /#2 · No condition · No growth phase.*No observations/,
    ]);
    const unmapped = page.getByRole('region', { name: 'Unmapped guild' });
    await expect(unmapped.getByRole('listitem')).toHaveCount(1);
    await orchard.getByRole('link', { name: 'Orchard' }).click();
    await expect(page.getByRole('article', { name: 'Orchard' })).toBeVisible();
    await page.goBack();
    await page.getByRole('button', { name: /Back to garden plants/ }).tap();
    await expect(search).toHaveValue('smith orchard');
    await expect(guild).toHaveValue('bed');
    await expect(status).toHaveValue('catalog');
    await page.getByRole('button', { name: 'Open saved plant list' }).tap();
    await option.tap();
    await page.getByRole('button', { name: /Back to garden plants/ }).tap();
    await expect(search).toHaveValue('smith orchard');
    await page.goBack();
    await expect(page.getByRole('article', { name: 'Unmapped guild' })).toBeVisible();
  },
);
