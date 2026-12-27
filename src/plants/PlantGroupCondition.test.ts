import { render } from '@testing-library/vue';
import { expect, it } from 'vitest';
import PlantGroupCondition from './PlantGroupCondition.vue';
import type { GardenThing } from '@/garden/gardenTypes';
import { gardenThing } from '@/testing/gardenThing';

it('shows phases for the first eight plants and averages only recorded vigor', async () => {
  const instances = Array.from({ length: 10 }, (_, index): GardenThing => ({
    ...gardenThing(String(index), 'apple'),
    growthPhase: index % 2 === 0 ? 'young' : undefined,
  }));
  instances[0]!.vigor = 4;
  instances[8]!.vigor = 5;
  const view = render(PlantGroupCondition, { props: { instances } });
  expect(view.getAllByRole('img', { name: 'Phase: Young' })).toHaveLength(4);
  expect(view.getByTitle('2 more plants')).toBeInTheDocument();
  expect(view.getByRole('meter', { name: 'Average condition: Thriving' })).toBeVisible();
  await view.rerender({ instances: [gardenThing('seedling', 'apple')] });
  expect(view.queryByLabelText('Plant condition')).not.toBeInTheDocument();
});
