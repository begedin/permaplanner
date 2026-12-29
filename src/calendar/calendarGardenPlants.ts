import { speciesGroupId, speciesGroupName } from '@/catalog/resolvePlant';
import { getSpecies } from '@/catalog/plantCatalog';
import { seasonCultivarId, type PlantSeasonGroup } from '@/garden/plantSeasonGroups';
import type { PlantIconId } from '@/plants/plantIcons/iconIds';

export type GardenSpeciesSidebarRow = {
  speciesId: string;
  name: string;
  nameLatin: string;
  iconId: PlantIconId;
  cultivarCount: number;
  plantCount: number;
  seasonGroups: PlantSeasonGroup[];
  cultivarLabels: string;
  cultivarLatinLabels: string;
};

export const formatSpeciesCounts = (
  cultivarCount: number,
  plantCount: number,
): string => {
  const cultivars = `${cultivarCount} ${cultivarCount === 1 ? 'cultivar' : 'cultivars'}`;
  const plants = `${plantCount} ${plantCount === 1 ? 'plant' : 'plants'}`;
  return `${cultivars} · ${plants}`;
};

export const listGardenSpecies = (
  groups: PlantSeasonGroup[],
): GardenSpeciesSidebarRow[] => {
  const bySpecies = Map.groupBy(groups, (group) => speciesGroupId(group.resolved));

  return [...bySpecies.entries()]
    .map(([speciesId, seasonGroups]) => {
      const first = seasonGroups[0]!.resolved;
      const species = getSpecies(speciesId);
      const cultivarIds = new Set<string | null>();
      const labels = new Set<string>();
      const latinLabels = new Set<string>();
      let plantCount = 0;
      for (const { resolved, cultivarLabel, count } of seasonGroups) {
        cultivarIds.add(seasonCultivarId(resolved));
        labels.add(cultivarLabel);
        if (resolved.cultivarLatin) latinLabels.add(resolved.cultivarLatin);
        plantCount += count;
      }
      return {
        speciesId,
        name: speciesGroupName(seasonGroups.map((group) => group.resolved)),
        nameLatin: species?.name_latin ?? '',
        iconId: species?.defaultIconId ?? first.iconId,
        cultivarCount: cultivarIds.size,
        plantCount,
        cultivarLabels: [...labels].sort().join(' '),
        cultivarLatinLabels: [...latinLabels].sort().join(' '),
        seasonGroups: seasonGroups.sort((a, b) =>
          a.cultivarLabel.localeCompare(b.cultivarLabel),
        ),
      };
    })
    .sort(
      (a, b) =>
        b.plantCount - a.plantCount ||
        b.cultivarCount - a.cultivarCount ||
        a.name.localeCompare(b.name),
    );
};

export const findPlacedSpecies = (
  groups: readonly PlantSeasonGroup[],
  speciesId: string,
) => groups.find((group) => speciesGroupId(group.resolved) === speciesId)?.resolved;
