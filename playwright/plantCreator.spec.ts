import {
  addPlantToGuild,
  collectBrowserErrors,
  createNewPlanThroughGate,
  openNavTab,
  openPlanSessionDrawer,
  selectGardenFile,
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

test('creates a custom species on a phone and links it from a saved guild', async ({
  page,
}) => {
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
  const maturity = page.getByRole('spinbutton', { name: 'Years to maturity' });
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

  await page.getByRole('link', { name: 'New guild' }).tap();
  await page.getByRole('button', { name: 'Edit plant in bed' }).tap();
  await page.getByRole('button', { name: /Edit saved plant/ }).tap();
  const dialog = page.getByRole('dialog');
  const useCatalog = dialog.getByRole('button', { name: 'Use catalog entry' });
  await useCatalog.tap();
  const search = dialog.getByRole('combobox', { name: 'Search catalog' });
  await search.fill('Fuji');
  await dialog.getByRole('option', { name: 'Fuji' }).tap();
  await dialog.getByRole('button', { name: 'Cancel' }).tap();
  await expect(dialog.getByLabel('Species name', { exact: true })).toHaveValue(
    'Winter shrub',
  );
  await useCatalog.tap();
  await search.fill('Genovese');
  await dialog.getByRole('option', { name: 'Genovese' }).tap();
  await dialog.getByRole('checkbox', { name: 'Keep bloom' }).tap();
  const confirm = dialog.getByRole('button', { name: 'Confirm catalog link' });
  await expect(confirm).toBeInViewport({ ratio: 1 });
  await confirm.tap();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: /Expand .*Genovese/ })).toBeVisible();
  await expect(page.getByText('Bloom Dec–Feb')).toBeVisible();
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

for (const width of [1280, 390]) {
  layoutTest(
    `creates missing plants from a guild search at ${width}px`,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const apples = createGrannySmiths();
      apples.plant.profile = { spreadM: 4, harvest: null };
      await importLayoutGarden(page, [apples]);
      await page.goto('/guilds/unmapped');
      await addPlantToGuild(
        page,
        'Granny Smith',
        'Apple (Malus domestica), Granny Smith',
      );
      await page.getByRole('button', { name: 'Save', exact: true }).click();
      await page.getByRole('button', { name: 'Plan', exact: true }).waitFor();
      await page.goto('/guilds/bed');
      const edit = page.getByRole('button', { name: 'Edit plant in bed' });
      const search = page.getByRole('combobox', {
        name: 'Species and cultivar',
        exact: true,
      });
      const dialog = page.getByRole('dialog');
      await edit.click();
      await page.getByRole('button', { name: /Edit saved plant/ }).click();
      await expect(dialog).toContainText(
        'Changes affect 3 plants in 2 guilds. Orchard, Unmapped guild',
      );
      await dialog
        .getByRole('button', { name: 'Restore default harvest months' })
        .click();
      await expect(dialog.getByLabel('Harvest start')).toHaveValue('');
      await expect(dialog.getByLabel('Mature width (m)')).toHaveValue('4');
      await dialog.getByRole('button', { name: 'Apply changes' }).click();

      await edit.click();
      await expect(page.getByText('Or replace 2 plants in Orchard only.')).toBeVisible();
      await search.fill('Winter shrub');
      await expect(page.getByText('No matches')).toBeVisible();
      await page.getByRole('button', { name: 'New custom species' }).tap();
      await expect(dialog.getByLabel('Species name', { exact: true })).toHaveValue(
        'Winter shrub',
      );
      await dialog.getByRole('button', { name: 'Create and replace' }).click();
      await expect(page.getByText('Winter shrub (2)')).toBeVisible();
      await page.getByRole('button', { name: 'Add plant to guild' }).click();
      await search.fill('Summer gold');
      await page.getByRole('button', { name: 'New custom cultivar' }).tap();
      const create = dialog.getByRole('button', { name: 'Create and add' });
      await expect(create).toBeDisabled();
      await expect(dialog.getByLabel('Cultivar name', { exact: true })).toHaveValue(
        'Summer gold',
      );
      const species = dialog.getByRole('combobox', { name: 'Catalog species' });
      await species.fill('pear');
      await species.press('Enter');
      await expect(create).toBeEnabled();
      await species.fill('pearr');
      await species.press('Tab');
      await expect(create).toBeDisabled();
      await species.fill('apple');
      await dialog
        .getByRole('option', { name: 'Apple (Malus domestica)', exact: true })
        .click();
      await create.click();
      await expect(
        page.getByRole('button', { name: /Expand Apple .*Summer gold/ }),
      ).toBeVisible();
      await page.getByRole('button', { name: 'Save', exact: true }).click();
      await page.getByRole('button', { name: 'Plan', exact: true }).waitFor();
      await page.goto('/guilds/unmapped');
      const otherGuild = page.getByRole('article', { name: 'Unmapped guild' });
      await expect(
        otherGuild.getByRole('button', { name: /Expand .*Granny Smith/ }),
      ).toBeVisible();
      await expect(otherGuild.getByText(/Harvest Aug–Oct/)).toBeVisible();
      await expect(otherGuild.getByText(/Winter shrub/)).toHaveCount(0);
      await openNavTab(page, 'Plants');
      await page
        .getByRole('combobox', { name: 'Saved garden plant' })
        .fill('Summer gold');
      await page.getByRole('option', { name: /Summer gold 1 plant/ }).click();
      await expect(
        page.getByText('Changes affect 1 plant in 1 guild. Orchard'),
      ).toBeVisible();
      await expect(page.getByLabel('Cultivar name', { exact: true })).toHaveValue(
        'Summer gold',
      );
      await expect(
        page.getByRole('button', { name: 'Restore default cultivar name' }),
      ).toHaveCount(0);
      await page.getByRole('button', { name: 'Use catalog entry' }).tap();
      await page.getByRole('button', { name: /Apple \(default\)/ }).tap();
      const keep = page.getByRole('checkbox', { name: 'Keep cultivar name' });
      const confirm = page.getByRole('button', { name: 'Confirm catalog link' });
      await keep.check();
      await expect(confirm).toBeDisabled();
      await expect(
        page.getByText('These choices match the saved profile.'),
      ).toBeVisible();
      await keep.uncheck();
      await expect(confirm).toBeEnabled();
    },
  );

  // Only a browser can verify the downloaded plan and the rendered canopy after import.
  layoutTest(
    `links a retired cultivar and keeps the merged plants after import at ${width}px`,
    async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 844 });
      const local = createLayoutPlant(
        {
          id: 'local',
          speciesId: 'apple',
          cultivarId: 'retired',
          cultivarOverride: { name: 'Granny Smth' },
          profile: { spreadM: 2 },
        },
        'Granny Smth',
        { x: 25, y: 25, diameter: 10 },
      );
      local.individuals[0].observations = [
        { id: 'bud', date: '2026-03-11', type: 'note', text: 'First bud' },
      ];
      await importLayoutGarden(page, [local, createGrannySmiths()]);
      await page.goto('/guilds/unmapped');
      await addPlantToGuild(page, 'Granny Smth', 'Apple (Malus domestica), Granny Smth');
      await openNavTab(page, 'Plants');
      const saved = page.getByRole('combobox', { name: 'Saved garden plant' });
      await saved.fill('Smth');
      await page.getByRole('option', { name: /Granny Smth 2 plants/ }).click();
      await expect(
        page.getByRole('combobox', { name: 'Catalog species and cultivar' }),
      ).toHaveCount(0);
      await page.getByRole('button', { name: 'Use catalog entry' }).tap();
      await expect(
        page.getByText(
          'Current profile covers 2 plants in 2 guilds. Orchard, Unmapped guild',
        ),
      ).toBeVisible();
      await page.getByRole('button', { name: /Granny Smith/ }).tap();
      const combined = page.getByText('Combined total of 4 plants in 2 guilds.');
      await expect(combined).toBeVisible();
      const keep = page.getByRole('checkbox', { name: 'Keep mature width (m)' });
      await keep.check();
      await expect(combined).toBeHidden();
      await expect(
        page.getByText(/2 plants in other profiles stay separate/),
      ).toBeVisible();
      await keep.uncheck();
      await expect(combined).toBeVisible();
      await page.getByRole('button', { name: 'Confirm catalog link' }).tap();
      const merged = page.getByText('4 plants · catalog');
      await expect(merged).toBeVisible();
      await page.keyboard.press('ControlOrMeta+z');
      await expect(page.getByText('2 plants · catalog')).toBeVisible();
      await page.keyboard.press('ControlOrMeta+Shift+z');
      await expect(merged).toBeVisible();

      await page.getByRole('button', { name: 'Save', exact: true }).click();
      await page.getByRole('button', { name: 'Plan', exact: true }).waitFor();
      await page.reload();
      await expect(merged).toBeVisible();

      await openPlanSessionDrawer(page);
      const plan = page.getByRole('dialog', { name: 'Plan' });
      const download = page.waitForEvent('download');
      await plan.getByRole('button', { name: 'Export JSON' }).click();
      const file = testInfo.outputPath('linked.json');
      await (await download).saveAs(file);
      await plan.getByRole('link', { name: 'Import JSON' }).click();
      await selectGardenFile(page, file);
      await openPlanSessionDrawer(page);
      await expect(plan).toContainText('Garden: linked');
      await page.keyboard.press('Escape');

      await openNavTab(page, 'Plants');
      await saved.fill('Granny Smith');
      await expect(page.getByRole('listbox').getByRole('option')).toHaveText(
        ['Granny Smith 4 plants · Orchard, Unmapped guild'],
        { useInnerText: true },
      );
      await saved.press('Escape');

      await openNavTab(page, 'Calendar');
      const history = page.getByLabel('Observation history').getByRole('listitem');
      await expect(history.filter({ hasText: 'First bud' })).toContainText(
        'Granny Smith #1 · Orchard',
      );
      await page.getByRole('link', { name: 'Plant calendar' }).click();
      const apple = page.getByRole('button', { name: /Apple .*1 cultivar · 4 plants/ });
      await expect(apple.getByTitle(/Aug harvest: .*Granny Smith ×4/)).toBeVisible();

      await page.goto('/guilds/bed/layout');
      const map = page.getByLabel('Draw plant canopies');
      await map.getByRole('button', { name: 'Select Granny Smith on layout' }).click();
      await page.getByRole('button', { name: 'Map settings' }).click();
      const slider = page.getByRole('slider', { name: 'Future view' });
      await slider.press('End');
      await expect(slider).toHaveValue('13');
      await expect(slider).toHaveAttribute('aria-valuetext', 'Final');
      await expect(page.getByText('Final', { exact: true })).toBeVisible();
      await expect(map.locator('[data-map-measure]')).toHaveText('6 × 6 m · R 3 m');
    },
  );
}
