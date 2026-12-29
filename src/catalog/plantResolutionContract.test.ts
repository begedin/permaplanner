import { expect, it } from 'vitest';
import sharedFixtures from '../../test/fixtures/plant_resolution.json';
import type { UserPlant } from '@/garden/gardenTypes';
import { resolveUserPlant } from './resolvePlant';

// JSON widens the domain's literal unions; this is the shared fixture boundary.
const fixtures = sharedFixtures as {
  name: string;
  plant: UserPlant;
  expected: Record<string, unknown>;
}[];

it.each(fixtures)('shared resolution contract: $name', ({ plant, expected }) => {
  const resolved = resolveUserPlant(plant);
  expect({
    ...resolved,
    nameLatin: resolved.nameLatin ?? null,
    cultivarLatin: resolved.cultivarLatin ?? null,
    blooming: resolved.blooming ?? null,
    harvest: resolved.harvest ?? null,
  }).toEqual(expected);
});
