<script setup lang="ts">
  import { computed, ref } from 'vue';
  import { v4 as uuidV4 } from 'uuid';
  import {
    buildGardenPicks,
    catalogGroups,
    catalogPick,
    defaultCatalogPick,
    type PlantPick,
  } from '@/catalog/catalogPlantPick';
  import { useGardenStore } from '@/garden/useGardenStore';
  import type { PlantOverrideFields, UserPlant } from '@/garden/gardenTypes';
  import { catalogPlantDetails } from '@/catalog/plantCatalog';
  import { isUnidentified, plantOrigin, resolveUserPlant } from '@/catalog/resolvePlant';
  import { PLANT_ICON_IDS } from './plantIcons/iconIds';
  import PlantCatalogCombobox from '@/catalog/PlantCatalogCombobox.vue';
  import AppPageHeader from '@/AppPageHeader.vue';
  import PlantIcon from './PlantIcon.vue';
  import UiIcon from '@/ui/uiIcons/UiIcon.vue';
  import PlantFunctions from './PlantFunctions.vue';
  import PlantLayers from './PlantLayers.vue';
  import PlantProfileFields from './PlantProfileFields.vue';
  import GardenSaveButton from '@/session/GardenSaveButton.vue';

  const garden = useGardenStore();

  const makeNewUserPlant = (): UserPlant => ({
    id: uuidV4(),
    speciesId: defaultCatalogPick.selection.speciesId,
    cultivarId: null,
  });

  const plantInEditing = ref<UserPlant>(makeNewUserPlant());
  const defaults = computed(() =>
    resolveUserPlant({ ...plantInEditing.value, profile: undefined }),
  );

  const resolvedPreview = computed(() => resolveUserPlant(plantInEditing.value));

  const savedPlant = computed(() =>
    garden.plants.find((p) => p.id === plantInEditing.value.id),
  );
  const independent = computed(
    () =>
      plantInEditing.value.speciesId === 'unknown' &&
      (!savedPlant.value || !isUnidentified(savedPlant.value)),
  );

  const setOverride = (
    slot: 'speciesOverride' | 'cultivarOverride',
    patch: PlantOverrideFields,
  ) => {
    const plant = plantInEditing.value;
    const fields = Object.entries({ ...plant[slot], ...patch }).filter(
      ([, value]) => value !== undefined,
    );
    plant[slot] = fields.length ? Object.fromEntries(fields) : undefined;
  };

  const editingCatalogPick = computed({
    get: () =>
      catalogPick(plantInEditing.value.speciesId, plantInEditing.value.cultivarId) ??
      null,
    set: (option: PlantPick | null) => {
      const pick = option?.selection;
      const plant = plantInEditing.value;
      if (
        pick?.kind !== 'catalog' ||
        (plant.speciesId === pick.speciesId && plant.cultivarId === pick.cultivarId)
      ) {
        return;
      }
      // A new catalog pick starts with the saved checkbox overrides.
      for (const slot of ['speciesOverride', 'cultivarOverride'] as const) {
        const saved = savedPlant.value?.[slot];
        setOverride(slot, {
          functions: saved?.functions?.slice(),
          layers: saved?.layers?.slice(),
        });
      }
      plant.speciesId = pick.speciesId;
      plant.cultivarId = pick.cultivarId;
    },
  });

  const sameChoices = (a: string[], b: string[]) =>
    a.every((choice) => b.includes(choice)) && b.every((choice) => a.includes(choice));

  const setTrait = <K extends 'functions' | 'layers' | 'iconId'>(
    field: K,
    value: NonNullable<PlantOverrideFields[K]>,
  ) => {
    const plant = plantInEditing.value;
    const { cultivar } = catalogPlantDetails(plant);
    const catalogField = field === 'iconId' ? 'defaultIconId' : field;
    const slot =
      plant.cultivarOverride?.[field] !== undefined ||
      savedPlant.value?.cultivarOverride?.[field] !== undefined ||
      (cultivar && catalogField in cultivar)
        ? 'cultivarOverride'
        : 'speciesOverride';
    const inherited = resolveUserPlant({
      ...plant,
      [slot]: { ...plant[slot], [field]: undefined },
    })[field];
    const same =
      Array.isArray(value) && Array.isArray(inherited)
        ? sameChoices(value, inherited)
        : value === inherited;
    setOverride(slot, { [field]: same ? undefined : value });
  };

  const gardenPicks = computed(() =>
    buildGardenPicks(garden.plants, garden.resolvedPlant, garden.catalogPlantIds),
  );
  const savedListOpen = ref(false);
  const selectedPlant = computed({
    get: () => gardenPicks.value.byId.get(plantInEditing.value.id)?.saved ?? null,
    set: (option: PlantPick | null) => {
      const pick = option?.selection;
      if (pick?.kind !== 'saved') return;
      const plant = garden.plants.find((p) => p.id === pick.plantId);
      if (plant) plantInEditing.value = JSON.parse(JSON.stringify(plant));
    },
  });

  const isNew = computed(() => !savedPlant.value);

  const customSpeciesName = computed({
    get: () => plantInEditing.value.speciesOverride?.name ?? '',
    set: (name: string) => setOverride('speciesOverride', { name: name || undefined }),
  });

  const customCultivarName = computed({
    get: () => plantInEditing.value.cultivarOverride?.name ?? '',
    set: (name: string) => setOverride('cultivarOverride', { name: name || undefined }),
  });
</script>
<template>
  <div class="flex h-full min-h-0 flex-col">
    <AppPageHeader>
      <template #breadcrumb>
        <h1 class="text-lg font-medium text-ink-800">Plants</h1>
      </template>
      <GardenSaveButton />
    </AppPageHeader>
    <form
      class="paper-card p-4 pb-16 scroll-pb-16 grid grid-cols-1 lg:grid-cols-[minmax(12rem,1fr)_minmax(16rem,1fr)_minmax(22rem,1.4fr)] items-start gap-5 flex-1 min-h-0 overflow-auto"
      @submit.prevent="garden.savePlant(plantInEditing)"
    >
      <section
        class="flex min-w-0 flex-col gap-3"
        aria-labelledby="garden-plants"
      >
        <h2
          id="garden-plants"
          class="text-ink-800 font-medium"
        >
          Garden plants
        </h2>
        <!-- Closing the list can enable Delete before the browser sends the click. -->
        <div
          v-if="garden.plants.length"
          class="flex items-center gap-1"
          @touchstart.self="savedListOpen && $event.preventDefault()"
        >
          <div class="min-w-0 flex-1">
            <PlantCatalogCombobox
              v-model="selectedPlant"
              :groups="gardenPicks.savedGroups"
              open-label="Open saved plant list"
              label="Saved garden plant"
              placeholder="Search garden plants…"
              @open-change="savedListOpen = $event"
            />
          </div>
          <button
            v-if="savedPlant && selectedPlant"
            type="button"
            class="btn-danger p-1 rounded-lg text-xs flex items-center justify-center"
            :class="{ 'pointer-events-none': savedListOpen }"
            :aria-label="`Delete plant ${selectedPlant.inputLabel}`"
            :disabled="savedListOpen || garden.plantIsUsed(savedPlant.id)"
            :title="
              garden.plantIsUsed(savedPlant.id)
                ? 'Remove this plant from its guilds before deleting it.'
                : `Delete plant ${selectedPlant.inputLabel}`
            "
            @click="
              garden.removePlant(savedPlant.id) && (plantInEditing = makeNewUserPlant())
            "
          >
            <UiIcon name="trash" />
          </button>
        </div>
        <p
          v-else
          class="text-sm text-ink-600"
        >
          No saved plants yet.
        </p>
        <button
          type="button"
          class="selectable-row"
          :class="{ 'selectable-row-active': isNew && !independent }"
          :aria-current="isNew && !independent ? 'true' : undefined"
          @click="plantInEditing = makeNewUserPlant()"
        >
          <UiIcon
            name="add"
            class="size-7"
          />
          <span>New from catalog</span>
        </button>
        <button
          type="button"
          class="selectable-row"
          :aria-current="isNew && independent ? 'true' : undefined"
          :class="{ 'selectable-row-active': isNew && independent }"
          @click="
            plantInEditing = { id: uuidV4(), speciesId: 'unknown', cultivarId: null }
          "
        >
          <UiIcon
            name="add"
            class="size-7"
          />New custom species
        </button>
      </section>

      <div class="flex flex-col gap-3 min-w-0">
        <h2 class="text-ink-800 font-medium">
          {{ independent ? 'Custom species' : 'Catalog' }}
        </h2>
        <PlantCatalogCombobox
          v-if="!independent"
          v-model="editingCatalogPick"
          :groups="catalogGroups"
          label="Catalog species and cultivar"
        />
        <p
          v-if="!independent"
          class="text-sm text-ink-600"
        >
          For a missing cultivar, select the default species and enter a cultivar name.
        </p>
        <label class="flex flex-col gap-1">
          <span class="text-ink-800">{{
            independent ? 'Species name' : 'Custom species name (optional)'
          }}</span>
          <input
            v-model.trim="customSpeciesName"
            class="p-1 input-soft text-ink-800"
            :placeholder="independent ? 'Enter a name' : 'Uses catalog name if empty'"
            :required="independent"
          />
        </label>
        <label class="flex flex-col gap-1">
          <span class="text-ink-800">Custom cultivar label (optional)</span>
          <input
            v-model.trim="customCultivarName"
            class="p-1 input-soft text-ink-800"
            :placeholder="independent ? 'Optional' : 'Uses catalog cultivar if empty'"
          />
        </label>

        <PlantProfileFields
          :key="plantInEditing.id"
          v-model="plantInEditing.profile"
          :defaults="defaults"
        />
      </div>

      <div class="flex flex-col gap-2 max-w-md min-w-0">
        <div class="flex flex-row items-center gap-2">
          <PlantIcon
            class="w-14 h-14 shrink-0 border border-parchment-300/55 rounded-xl"
            :plant="resolvedPreview"
          />
          <p class="text-sm text-ink-600">
            {{ resolvedPreview.cultivar || resolvedPreview.name }} ·
            {{ plantOrigin(plantInEditing) }}
          </p>
        </div>

        <div class="flex flex-col gap-1">
          <span class="text-ink-800">Icon</span>
          <div
            class="flex flex-row flex-wrap gap-1 max-w-xs"
            role="list"
            aria-label="Plant icons"
          >
            <button
              v-for="iconId in PLANT_ICON_IDS"
              :key="iconId"
              type="button"
              class="icon-picker-btn"
              :class="resolvedPreview.iconId === iconId && 'icon-picker-btn-selected'"
              :aria-pressed="resolvedPreview.iconId === iconId"
              :aria-label="iconId"
              @click="setTrait('iconId', iconId)"
            >
              <PlantIcon
                class="w-7 h-7"
                :plant="{ ...resolvedPreview, iconId }"
              />
            </button>
          </div>
        </div>

        <PlantFunctions
          :value="[...new Set(resolvedPreview.functions)]"
          @update:value="setTrait('functions', $event)"
        />
        <PlantLayers
          :value="[...new Set(resolvedPreview.layers)]"
          @update:value="setTrait('layers', $event)"
        />

        <button
          type="submit"
          class="px-3 py-1.5 btn-soft-muted btn-soft-sm text-sm"
          :disabled="independent && !customSpeciesName.trim()"
        >
          {{ isNew ? 'Create' : 'Apply changes' }}
        </button>
      </div>
    </form>
  </div>
</template>
