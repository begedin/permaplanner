import type { GuildFunction, GuildLayer } from '@/garden/gardenTypes';
import type { GuildPlantGroupRow } from '@/guilds/guildPlantGroups';
import {
  CATALOG_MONTH_LABELS,
  CATALOG_MONTH_LABELS_2,
  isMonthInCatalogPeriod,
} from '@/catalog/plantCatalog';
import type { PlantSeasonGroup } from '@/garden/plantSeasonGroups';

const formatRows = (
  heading: string,
  rows: { label: string; count: number }[],
): string => {
  if (rows.length === 0) {
    return `${heading}: none`;
  }
  const list = rows
    .map((r) => (r.count > 1 ? `${r.label} ×${r.count}` : r.label))
    .join(', ');
  return `${heading}: ${list}`;
};

export const functionLabelTooltip = (
  rowsByLabel: readonly GuildPlantGroupRow[],
  fn: GuildFunction,
  fnLabel: string,
): string =>
  formatRows(
    fnLabel,
    rowsByLabel.filter((r) => r.representativeResolved.functions.includes(fn)),
  );

export const layerLabelTooltip = (
  rowsByLabel: readonly GuildPlantGroupRow[],
  layer: GuildLayer,
  layerLabel: string,
): string =>
  formatRows(
    layerLabel,
    rowsByLabel.filter((r) => r.representativeResolved.layers.includes(layer)),
  );

type SeasonEntry = Pick<PlantSeasonGroup, 'label' | 'phenology' | 'count'>;

const monthCell = (heading: string, entries: SeasonEntry[]) => ({
  count: entries.reduce((sum, entry) => sum + entry.count, 0),
  title: formatRows(heading, entries),
});

export const seasonCalendarMonths = (groups: readonly SeasonEntry[]) => {
  const sorted = [...groups].sort((a, b) => a.label.localeCompare(b.label));
  return CATALOG_MONTH_LABELS.map((name, index) => {
    const month = index + 1;
    const harvesting: SeasonEntry[] = [];
    const blooming: SeasonEntry[] = [];
    const active: SeasonEntry[] = [];
    for (const group of sorted) {
      const periods = group.phenology;
      const harvest = periods.harvest && isMonthInCatalogPeriod(month, periods.harvest);
      const bloom = periods.blooming && isMonthInCatalogPeriod(month, periods.blooming);
      if (harvest) harvesting.push(group);
      if (bloom) blooming.push(group);
      if (harvest || bloom) active.push(group);
    }
    return {
      label: CATALOG_MONTH_LABELS_2[index],
      title: formatRows(name, active),
      harvest: monthCell(`${name} harvest`, harvesting),
      blooming: monthCell(`${name} bloom`, blooming),
    };
  });
};
