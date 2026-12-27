import type { DeepReadonly } from 'vue';
import Fuse, { type IFuseOptions } from 'fuse.js';

import type { Guild, Plant } from '@/garden/gardenTypes';
import { plantDisplayLabel } from '@/catalog/resolvePlant';

export const defaultFuzzySearchOptions = {
  threshold: 0.35,
  ignoreLocation: true,
  minMatchCharLength: 2,
  includeScore: true,
  includeMatches: true,
} as const satisfies Pick<
  IFuseOptions<unknown>,
  | 'threshold'
  | 'ignoreLocation'
  | 'minMatchCharLength'
  | 'includeScore'
  | 'includeMatches'
>;

export type GuildSearchRecord = {
  guildId: string;
  name: string;
  plantLabels: string;
  observations: string;
};

export const guildFuseOptions: IFuseOptions<GuildSearchRecord> = {
  keys: [
    { name: 'name', weight: 0.6 },
    { name: 'plantLabels', weight: 0.3 },
    { name: 'observations', weight: 0.1 },
  ],
  ...defaultFuzzySearchOptions,
};

/** Shared fuzzy settings for per-field highlight (`Fuse.match`). */
export const guildFuzzyMatchOptions = {
  threshold: guildFuseOptions.threshold,
  ignoreLocation: guildFuseOptions.ignoreLocation,
  minMatchCharLength: guildFuseOptions.minMatchCharLength,
  includeMatches: true,
};

export const buildGuildSearchRecord = (
  guild: DeepReadonly<Guild>,
  resolvePlant: (plantId: string) => Plant,
): GuildSearchRecord => {
  const labels = new Set<string>();
  for (const thing of guild.plants) {
    labels.add(thing.nameOrCultivar);
    const plant = resolvePlant(thing.plantId);
    labels.add(plantDisplayLabel(plant));
    labels.add(plant.name);
    if (plant.cultivar) {
      labels.add(plant.cultivar);
    }
    if (plant.nameLatin) {
      labels.add(plant.nameLatin);
    }
    if (plant.cultivarLatin) {
      labels.add(plant.cultivarLatin);
    }
  }

  return {
    guildId: guild.id,
    name: guild.name,
    plantLabels: [...labels].filter(Boolean).join(' '),
    observations: [
      ...(guild.observations ?? []),
      ...guild.plants.flatMap((plant) => plant.observations ?? []),
    ]
      .map((entry) => entry.text)
      .join(' '),
  };
};

export const searchByFuse = <TRecord, TResult>(
  records: TRecord[],
  query: string,
  options: IFuseOptions<TRecord>,
  mapHit: (record: TRecord) => TResult | undefined,
): TResult[] => {
  const q = query.trim();
  if (!q) {
    return records
      .map(mapHit)
      .filter((item): item is NonNullable<TResult> => item !== undefined);
  }

  const fuse = new Fuse(records, options);
  return fuse
    .search(q)
    .map((hit) => mapHit(hit.item))
    .filter((item): item is NonNullable<TResult> => item !== undefined);
};

export const searchGuilds = (
  guilds: DeepReadonly<Guild[]>,
  query: string,
  resolvePlant: (plantId: string) => Plant,
): DeepReadonly<Guild>[] => {
  if (!query.trim()) return [...guilds];
  const byId = new Map(guilds.map((g) => [g.id, g]));
  return searchByFuse(
    guilds.map((g) => buildGuildSearchRecord(g, resolvePlant)),
    query,
    guildFuseOptions,
    (record) => byId.get(record.guildId),
  );
};

export type HighlightSegment = {
  text: string;
  match: boolean;
};

type InclusiveRange = [number, number];

/** Span disjoint fuzzy indices into one contiguous highlight. */
export const spanHighlightRanges = (ranges: InclusiveRange[]): InclusiveRange[] => {
  if (ranges.length === 0) {
    return [];
  }

  let start = Infinity;
  let end = -Infinity;
  for (const [rangeStart, rangeEnd] of ranges) {
    start = Math.min(start, rangeStart);
    end = Math.max(end, rangeEnd);
  }

  return [[start, end]];
};

export const highlightSegments = (text: string, query: string): HighlightSegment[] => {
  const q = query.trim();
  let fuzzyRanges: InclusiveRange[] = [];
  if (q && text) {
    const result = Fuse.match(q, text, guildFuzzyMatchOptions);
    if (result.isMatch && result.indices) {
      fuzzyRanges = [...result.indices];
    }
  }
  const ranges = spanHighlightRanges(fuzzyRanges);
  if (ranges.length === 0) {
    return [{ text, match: false }];
  }

  const segments: HighlightSegment[] = [];
  let cursor = 0;

  for (const [start, end] of ranges) {
    if (cursor < start) {
      segments.push({ text: text.slice(cursor, start), match: false });
    }
    segments.push({ text: text.slice(start, end + 1), match: true });
    cursor = end + 1;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), match: false });
  }

  return segments;
};
