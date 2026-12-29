import {
  addPlantToGuild,
  collectBrowserErrors,
  createNewPlanThroughGate,
  openNavTab,
} from './helpers';
import {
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
  const catalog = page.getByRole('combobox', { name: 'Catalog species and cultivar' });
  await catalog.fill('Genovese');
  await page.getByRole('option', { name: 'Genovese' }).click();
  await page.getByPlaceholder('Uses catalog name if empty').fill('Sweet basil');
  await page.getByRole('button', { name: 'Create' }).click();
  const saved = page.getByRole('combobox', { name: 'Saved garden plant' });
  await expect(saved).toHaveValue('Sweet basil, Genovese');
  await page.getByRole('button', { name: 'New from catalog' }).click();
  await catalog.fill('Honeycrisp');
  await page.getByRole('option', { name: 'Honeycrisp' }).click();
  await page.getByRole('button', { name: 'Create' }).click();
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
  await saved.fill('no such plant');
  await expect(page.getByText('No matches', { exact: true })).toBeVisible();
  await saved.press('Escape');
  await expect(saved).toHaveValue('Sweet basil, Genovese');
  await page.getByRole('button', { name: /Open saved plant list/ }).click();
  await expect(page.getByRole('option', { name: 'Genovese' })).toBeVisible();
  await saved.fill('Sweet basil, Genovese');
  await expect(page.getByRole('listbox').getByRole('option')).toHaveText(['Genovese']);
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
    await expect(list.getByRole('option')).toHaveText([
      'Fuji · catalog',
      'Fuji · catalog #2',
      'Fuji · customized · 2 m',
      'Fuji · customized · 5 m',
    ]);
    await list.getByRole('option', { name: /5 m/ }).click();
    await expect(page.getByLabel('Mature width (m)')).toHaveValue('5');
    await page.goto('/guilds/bed');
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
