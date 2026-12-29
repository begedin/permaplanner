import { defineStore } from 'pinia';
import { computed, readonly, toRefs } from 'vue';
import {
  createObservation,
  type Observation,
  type ObservationTarget,
} from '@/observations/observations';
import { uuid } from './utils';
import { usePlanStateStore } from './usePlanStateStore';
import { withPersistedGuildPlantLabels } from './guildPlantLabels';
import {
  hasPlantPlacement,
  type Guild,
  type GardenThing,
  type MulchLevel,
  type Plant,
  type PlantSelection,
  type UserPlant,
} from './gardenTypes';
import type { GrowthPhase, PlantVigor } from '@/plants/guildPlantInstanceStatus';
import { groupPlantsForSeason } from './plantSeasonGroups';
import { catalogKey } from '@/catalog/plantCatalog';
import type { CatalogAdoptionPlan } from '@/catalog/catalogAdoption';
import { confirmGuildDeletion } from '@/guilds/confirmGuildDeletion';
import { pathBounds } from '@/map/guildPathBounds';
import { cloneGuildPath, joinPaths, type GuildPath } from '@/map/guildPathClip';
import { plantDisplayLabel, plantOrigin, resolveUserPlant } from '@/catalog/resolvePlant';
import { useGuildHover } from '@/guilds/useGuildHover';
import { usePlanCommandHistory } from './usePlanCommandHistory';

const FALLBACK_PLANT: Plant = {
  unidentified: true,
  id: '__fallback__',
  speciesId: 'unknown',
  cultivarId: null,
  name: 'Plant',
  cultivar: null,
  iconId: 'seedling',
  functions: [],
  layers: [],
};

export const useGardenStore = defineStore('garden', () => {
  const plan = usePlanStateStore();
  const { plants, guilds, observations } = toRefs(plan.state);
  const commandHistory = usePlanCommandHistory();
  const { clearHoverIf } = useGuildHover();

  const mergeGuilds = (sourceId: string, targetId: string): boolean => {
    const source = guilds.value.find((g) => g.id === sourceId);
    const target = guilds.value.find((g) => g.id === targetId);
    if (!source || !target || sourceId === targetId) {
      return false;
    }
    const path = joinPaths(source.path, target.path);
    commandHistory.runMutation(() => {
      source.name = `${source.name} + ${target.name}`;
      if (target.observations?.length) {
        source.observations = [...(source.observations ?? []), ...target.observations];
      }
      source.path = path;
      source.plants.push(...target.plants);
      removeGuildWithoutConfirm(targetId);
    });
    return true;
  };

  const plantsById = computed(() => {
    const m: Record<string, Plant> = {};
    for (const up of plants.value) {
      m[up.id] = resolveUserPlant(up);
    }
    return m;
  });

  const resolvedPlant = (id: string): Plant => plantsById.value[id] ?? FALLBACK_PLANT;

  const catalogLinks = computed(() => {
    const byPlantId = new Map<string, string>();
    const reusable = new Map<string, string>();
    for (const plant of plants.value) {
      const origin = plantOrigin(plant);
      if (origin !== 'catalog' && origin !== 'customized') continue;
      const key = catalogKey(plant.speciesId, plant.cultivarId);
      byPlantId.set(plant.id, key);
      if (origin === 'catalog' && !reusable.has(key)) reusable.set(key, plant.id);
    }
    return { byPlantId, reusable };
  });

  const removeGuildWithoutConfirm = (id: string) => {
    guilds.value = guilds.value.filter((g) => g.id !== id);
    clearHoverIf(id);
  };

  const createGuild = () => {
    let created!: Guild;
    commandHistory.runMutation(() => {
      created = {
        id: uuid(),
        name: 'New guild',
        path: [],
        plants: [],
        mulchLevel: 1,
      };
      guilds.value.push(created);
    });
    return readonly(created);
  };

  const removeGuild = (id: string) => {
    const guild = guilds.value.find((g) => g.id === id);
    if (!guild || !confirmGuildDeletion(guild.name)) {
      return;
    }
    commandHistory.runMutation(() => removeGuildWithoutConfirm(id));
  };

  /** Clears the guild bed on the aerial map; keeps the guild and its plants. */
  const removeGuildFromAerialMap = (id: string) => {
    commandHistory.runMutation(() => {
      const g = guilds.value.find((guild) => guild.id === id);
      if (g) {
        g.path = [];
      }
    });
  };

  const setGuildPath = (guildId: string, path: GuildPath, movePlants = false) => {
    commandHistory.runMutation(() => {
      const guild = guilds.value.find((g) => g.id === guildId);
      if (!guild) {
        return;
      }
      if (movePlants && guild.path.length && path.length) {
        const before = pathBounds(guild.path.flat(2));
        const after = pathBounds(path.flat(2));
        for (const thing of guild.plants.filter(hasPlantPlacement)) {
          thing.x += after.x - before.x;
          thing.y += after.y - before.y;
        }
      }
      guild.path = cloneGuildPath(path);
    });
  };

  const resolvePlantId = (selection: PlantSelection) => {
    if (selection.kind === 'new') {
      const { plant } = selection;
      if (plantsById.value[plant.id]) return;
      plants.value.push(JSON.parse(JSON.stringify(plant)));
      return plant.id;
    }
    if (selection.kind === 'saved') return plantsById.value[selection.plantId]?.id;
    const { speciesId, cultivarId } = selection;
    const existing = catalogLinks.value.reusable.get(catalogKey(speciesId, cultivarId));
    if (existing !== undefined) return existing;
    const id = uuid();
    plants.value.push({ id, speciesId, cultivarId });
    return id;
  };

  const addPlantToGuild = (guildId: string, selection: PlantSelection) => {
    commandHistory.runMutation(() => {
      const guild = guilds.value.find((g) => g.id === guildId);
      if (!guild) return;
      const plantId = resolvePlantId(selection);
      if (plantId === undefined) return;
      guild.plants.push({
        id: uuid(),
        plantId,
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        placed: false,
        nameOrCultivar: plantDisplayLabel(resolvedPlant(plantId)),
      });
    });
  };

  const setPlantPlacement = (
    guildId: string,
    thingId: string,
    { x, y, width }: Pick<GardenThing, 'x' | 'y' | 'width'>,
  ) => {
    const thing = guilds.value
      .find((guild) => guild.id === guildId)
      ?.plants.find((plant) => plant.id === thingId);
    if (!thing || ![x, y, width].every(Number.isFinite) || width <= 0) return;
    commandHistory.runMutation(() => {
      Object.assign(thing, { x, y, width, height: width, placed: true });
    });
  };

  const removePlantPlacement = (guildId: string, thingId: string) => {
    commandHistory.runMutation(() => {
      const thing = guilds.value
        .find((g) => g.id === guildId)
        ?.plants.find((t) => t.id === thingId);
      if (thing) Object.assign(thing, { x: 0, y: 0, width: 0, height: 0, placed: false });
    });
  };

  const setMatureSpread = (guildId: string, thingId: string, meters?: number) => {
    const thing = guilds.value
      .find((g) => g.id === guildId)
      ?.plants.find((p) => p.id === thingId);
    if (
      !thing ||
      thing.matureSpreadM === meters ||
      (meters !== undefined && (!Number.isFinite(meters) || meters <= 0))
    )
      return;
    commandHistory.runMutation(() => {
      if (meters === undefined) delete thing.matureSpreadM;
      else thing.matureSpreadM = meters;
    });
  };

  const updateGuildName = (guildId: string, name: string) => {
    commandHistory.runMutation(() => {
      const guild = guilds.value.find((g) => g.id === guildId);
      if (guild) {
        guild.name = name;
      }
    });
  };

  const changeObservations = (
    { guildId, thingId }: ObservationTarget,
    change: (entries: readonly Observation[]) => Observation[],
  ) => {
    const guild = guilds.value.find((g) => g.id === guildId);
    const owner =
      thingId === undefined ? guild : guild?.plants.find((plant) => plant.id === thingId);
    if ((guildId !== undefined || thingId !== undefined) && !owner) return;
    commandHistory.runMutation(() => {
      if (owner) owner.observations = change(owner.observations ?? []);
      else observations.value = change(observations.value);
    });
  };

  const recordObservation = (
    fields: Omit<Observation, 'id'>,
    target: ObservationTarget = {},
    id?: string,
  ) => {
    if (!fields.text.trim() || !fields.date) return;
    changeObservations(target, (entries) =>
      id
        ? entries.map((entry) => (entry.id === id ? { ...entry, ...fields } : entry))
        : [...entries, createObservation(fields)],
    );
  };

  const removeObservation = (target: ObservationTarget, id: string) =>
    changeObservations(target, (entries) => entries.filter((entry) => entry.id !== id));

  const setGuildMulchLevel = (guildId: string, level: MulchLevel) => {
    commandHistory.runMutation(() => {
      const guild = guilds.value.find((g) => g.id === guildId);
      if (guild) {
        guild.mulchLevel = level;
      }
    });
  };

  const removeGuildThings = (guildId: string, thingIds: string[]) => {
    if (thingIds.length === 0) {
      return;
    }
    commandHistory.runMutation(() => {
      const guild = guilds.value.find((g) => g.id === guildId);
      if (!guild) {
        return;
      }
      const idSet = new Set(thingIds);
      for (let i = guild.plants.length - 1; i >= 0; i--) {
        if (idSet.has(guild.plants[i]!.id)) {
          guild.plants.splice(i, 1);
        }
      }
    });
  };

  const setGuildThingGrowthPhase = (
    guildId: string,
    thingId: string,
    phase: GrowthPhase | '',
  ) => {
    commandHistory.runMutation(() => {
      const guild = guilds.value.find((g) => g.id === guildId);
      const thing = guild?.plants.find((t) => t.id === thingId);
      if (!thing) {
        return;
      }
      if (phase === '') {
        delete thing.growthPhase;
      } else {
        thing.growthPhase = phase;
      }
    });
  };

  const setGuildThingVigor = (
    guildId: string,
    thingId: string,
    vigor: PlantVigor | undefined,
  ) => {
    commandHistory.runMutation(() => {
      const guild = guilds.value.find((g) => g.id === guildId);
      const thing = guild?.plants.find((t) => t.id === thingId);
      if (!thing) {
        return;
      }
      if (vigor === undefined) {
        delete thing.vigor;
      } else {
        thing.vigor = vigor;
      }
    });
  };

  const replaceGuildPlants = (
    guildId: string,
    thingIds: string[],
    selection: PlantSelection,
  ) => {
    commandHistory.runMutation(() => {
      const guild = guilds.value.find((g) => g.id === guildId);
      if (!guild) return;
      const targets = new Set(thingIds);
      const plantId = resolvePlantId(selection);
      if (plantId === undefined) return;
      const label = plantDisplayLabel(resolvedPlant(plantId));
      const catalog = catalogLinks.value.byPlantId;
      const nextKey = catalog.get(plantId);
      for (const thing of guild.plants) {
        if (!targets.has(thing.id) || thing.plantId === plantId) continue;
        if (!nextKey || catalog.get(thing.plantId) !== nextKey)
          delete thing.matureSpreadM;
        thing.plantId = plantId;
        thing.nameOrCultivar = label;
      }
    });
  };

  const plantIsUsed = (plantId: string) =>
    guilds.value.some((guild) => guild.plants.some((thing) => thing.plantId === plantId));

  const removePlant = (plantId: string): boolean => {
    if (plantIsUsed(plantId)) return false;
    commandHistory.runMutation(() => {
      plants.value = plants.value.filter((plant) => plant.id !== plantId);
    });
    return true;
  };

  const adoptCatalogEntry = (adoption: CatalogAdoptionPlan) => {
    if (adoption.unchanged) return;
    const { linked, targetId, affectedIds } = adoption;
    const index = plants.value.findIndex((plant) => plant.id === linked.id);
    if (index < 0 || plantOrigin(plants.value[index]) !== 'custom') return;
    commandHistory.runMutation(() => {
      if (targetId === linked.id) {
        plants.value[index] = JSON.parse(JSON.stringify(linked));
      } else {
        plants.value = plants.value.filter(
          ({ id }) => id === targetId || !affectedIds.has(id),
        );
      }
      // Linking identifies the same individuals. Their nursery widths still apply.
      const label = plantDisplayLabel(resolvedPlant(targetId));
      for (const guild of guilds.value) {
        for (const thing of guild.plants) {
          if (!affectedIds.has(thing.plantId)) continue;
          thing.plantId = targetId;
          thing.nameOrCultivar = label;
        }
      }
    });
    return targetId;
  };

  const savePlant = (plant: UserPlant) => {
    commandHistory.runMutation(() => {
      const saved: UserPlant = JSON.parse(JSON.stringify(plant));
      const index = plants.value.findIndex((item) => item.id === saved.id);
      if (index < 0) plants.value.push(saved);
      else {
        const previous = plants.value[index];
        if (
          catalogKey(previous.speciesId, previous.cultivarId) !==
          catalogKey(saved.speciesId, saved.cultivarId)
        ) {
          for (const guild of guilds.value) {
            for (const thing of guild.plants) {
              if (thing.plantId === saved.id) delete thing.matureSpreadM;
            }
          }
        }
        plants.value[index] = saved;
      }
      guilds.value = withPersistedGuildPlantLabels(plan.state).guilds;
    });
  };

  return {
    plants: computed(() => readonly(plants.value)),
    savePlant,
    adoptCatalogEntry,
    plantIsUsed,
    removePlant,
    plantsById,
    catalogPlantIds: computed(() => readonly(catalogLinks.value.reusable)),
    resolvedPlant,
    seasonGroups: computed(() =>
      groupPlantsForSeason(
        readonly(guilds.value).flatMap((guild) => guild.plants),
        resolvedPlant,
      ),
    ),
    guilds: computed(() => readonly(guilds.value)),

    mergeGuilds,
    removeGuild,
    removeGuildFromAerialMap,
    setGuildPath,
    createGuild,

    setPlantPlacement,
    setMatureSpread,
    removePlantPlacement,
    addPlantToGuild,
    replaceGuildPlants,
    updateGuildName,
    observations: computed(() => readonly(observations.value)),
    recordObservation,
    removeObservation,
    setGuildMulchLevel,
    removeGuildThings,
    setGuildThingGrowthPhase,
    setGuildThingVigor,
  };
});
