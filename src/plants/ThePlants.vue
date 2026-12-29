<script setup lang="ts">
  import { computed, ref, watch } from 'vue';
  import { useMediaQuery } from '@vueuse/core';
  import { useRoute, useRouter } from 'vue-router';
  import { v4 as uuidV4 } from 'uuid';
  import {
    catalogGroups,
    catalogPick,
    defaultCatalogPick,
    type PlantPick,
  } from '@/catalog/catalogPlantPick';
  import { useGardenStore } from '@/garden/useGardenStore';
  import type { PlantOverrideFields, UserPlant } from '@/garden/gardenTypes';
  import { catalogPlantDetails } from '@/catalog/plantCatalog';
  import { isUnidentified, plantOrigin, resolveUserPlant } from '@/catalog/resolvePlant';
  import { usePlantInventoryStore } from './usePlantInventoryStore';
  import { PLANT_ICON_IDS } from './plantIcons/iconIds';
  import PlantCatalogCombobox from '@/catalog/PlantCatalogCombobox.vue';
  import AppPageHeader from '@/AppPageHeader.vue';
  import PlantGuildDetails from './PlantGuildDetails.vue';
  import PlantIcon from './PlantIcon.vue';
  import UiIcon from '@/ui/uiIcons/UiIcon.vue';
  import PlantFunctions from './PlantFunctions.vue';
  import PlantLayers from './PlantLayers.vue';
  import PlantProfileFields from './PlantProfileFields.vue';
  import GardenSaveButton from '@/session/GardenSaveButton.vue';

  const garden = useGardenStore();
  const inventory = usePlantInventoryStore();
  const route = useRoute();
  const router = useRouter();
  const compact = useMediaQuery('(width < 1024px)');
  const savedPlant = computed(() =>
    garden.plants.find((plant) => plant.id === route.query.plant),
  );
  const editorMode = computed(() => {
    if (savedPlant.value) return 'saved';
    const { create } = route.query;
    return create === 'catalog' || create === 'custom' ? create : 'inventory';
  });
  const showDetail = computed(() => compact.value && editorMode.value !== 'inventory');
  const showEditor = computed(() => !compact.value || editorMode.value !== 'inventory');
  const savedListOpen = ref(false);
  const editorSearch = ref('');
  // Headless UI selects the active option on blur and Tab. Only an explicit choice opens details.
  const leavingSearch = ref(false);
  const form = ref<HTMLFormElement>();

  // Undo replaces every plant object, even when only a guild changed.
  const savedProfile = computed(() => JSON.stringify(savedPlant.value));
  const draftPlant = (): UserPlant => {
    if (savedProfile.value) return JSON.parse(savedProfile.value);
    return {
      id: uuidV4(),
      speciesId:
        editorMode.value === 'custom'
          ? 'unknown'
          : defaultCatalogPick.selection.speciesId,
      cultivarId: null,
    };
  };
  const plantInEditing = ref(draftPlant());
  watch([editorMode, savedProfile], ([mode], [previous]) => {
    // The first edit activates the catalog draft already visible on desktop.
    if (previous === 'inventory' && mode === 'catalog') return;
    plantInEditing.value = draftPlant();
    savedListOpen.value = false;
    editorSearch.value = '';
    if (form.value) form.value.scrollTop = 0;
  });

  const openEditor = (query: { plant: string } | { create: 'catalog' | 'custom' }) => {
    editorSearch.value = '';
    if (router.resolve({ query }).fullPath === route.fullPath) {
      plantInEditing.value = draftPlant();
      return;
    }
    router.push({
      query,
      state: { fromPlantInventory: editorMode.value === 'inventory' },
    });
  };

  const returnToInventory = () => {
    if (router.options.history.state.fromPlantInventory) router.back();
    else router.replace({ query: {} });
  };

  watch(
    [() => route.query.plant, savedPlant],
    ([id, plant], [, previousPlant]) => {
      if (!id || plant) return;
      // Going back on a stale history entry would trap Forward on that entry.
      if (previousPlant?.id === id) returnToInventory();
      else router.replace({ query: {} });
    },
    { immediate: true },
  );

  // Field edits keep the draft object. Navigation replaces it.
  watch(
    plantInEditing,
    (plant, previous) => {
      if (plant === previous && editorMode.value === 'inventory')
        openEditor({ create: 'catalog' });
    },
    { deep: true },
  );

  const savePlant = () => {
    garden.savePlant(plantInEditing.value);
    if (!savedPlant.value) router.replace({ query: { plant: plantInEditing.value.id } });
  };

  const defaults = computed(() =>
    resolveUserPlant({ ...plantInEditing.value, profile: undefined }),
  );

  const resolvedPreview = computed(() => resolveUserPlant(plantInEditing.value));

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

  const selectedEntry = computed(() => inventory.byId.get(plantInEditing.value.id));
  const inventorySearch = computed({
    get: () => (selectedEntry.value ? editorSearch.value : inventory.search),
    set: (value: string) => {
      if (selectedEntry.value) editorSearch.value = value;
      else inventory.search = value;
    },
  });
  const protectDelete = computed(
    () => !showDetail.value && (savedListOpen.value || !!editorSearch.value),
  );
  const selectedPlant = computed({
    get: () => selectedEntry.value?.pick ?? null,
    set: (option: PlantPick | null) => {
      const pick = option?.selection;
      if (leavingSearch.value || pick?.kind !== 'saved') return;
      inventory.search = inventorySearch.value;
      openEditor({ plant: pick.plantId });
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
      ref="form"
      class="paper-card p-4 pb-16 scroll-pb-16 grid grid-cols-1 lg:grid-cols-[minmax(12rem,1fr)_minmax(16rem,1fr)_minmax(22rem,1.4fr)] items-start gap-5 flex-1 min-h-0 overflow-auto"
      @submit.prevent="savePlant"
    >
      <section
        class="flex min-w-0 flex-col gap-3"
        :aria-labelledby="showDetail ? undefined : 'garden-plants'"
      >
        <h2
          v-if="!showDetail"
          id="garden-plants"
          class="text-ink-800 font-medium"
        >
          Garden plants
        </h2>
        <div
          v-if="!showDetail && garden.plants.length"
          class="grid grid-cols-2 gap-2 text-sm text-ink-700"
        >
          <label class="grid min-w-0 gap-1">
            Guild
            <select
              v-model="inventory.guildId"
              class="input-soft min-w-0 p-1.5"
            >
              <option value="">All guilds</option>
              <option
                v-for="guild in garden.guilds"
                :key="guild.id"
                :value="guild.id"
              >
                {{ guild.name || 'Unnamed guild' }}
              </option>
            </select>
          </label>
          <label class="grid min-w-0 gap-1">
            Catalog status
            <select
              v-model="inventory.status"
              class="input-soft min-w-0 p-1.5"
            >
              <option value="">All statuses</option>
              <option value="catalog">Catalog</option>
              <option value="customized">Customized</option>
              <option value="custom">Custom</option>
              <option value="unidentified">Unidentified</option>
            </select>
          </label>
        </div>
        <!-- Closing the list can enable Delete before the browser sends the click. -->
        <div
          v-if="showDetail || garden.plants.length"
          class="flex items-center gap-1"
          @click.self="editorSearch = ''"
          @touchstart.self.prevent="editorSearch = ''"
        >
          <button
            v-if="showDetail"
            type="button"
            class="link-soft mr-auto py-1 text-sm"
            @click="returnToInventory"
          >
            ← Back to garden plants
          </button>
          <div
            v-else
            class="min-w-0 flex-1"
            @focusin="leavingSearch = false"
            @blur.capture="leavingSearch = true"
            @keydown.tab.capture="leavingSearch = true"
            @keydown.esc.capture="inventorySearch = ''"
          >
            <PlantCatalogCombobox
              v-model="selectedPlant"
              v-model:search="inventorySearch"
              :groups="inventory.groups"
              open-label="Open saved plant list"
              label="Saved garden plant"
              placeholder="Search plants or guilds…"
              @vue:unmounted="savedListOpen = false"
              @open-change="
                savedListOpen = $event;
                leavingSearch = false;
              "
            />
          </div>
          <button
            v-if="savedPlant && selectedEntry"
            type="button"
            class="btn-danger p-1 rounded-lg text-xs flex items-center justify-center"
            :class="{ 'pointer-events-none': protectDelete }"
            :aria-label="`Delete plant ${selectedEntry.pick.inputLabel}`"
            :disabled="protectDelete || selectedEntry.count > 0"
            :title="
              selectedEntry.count > 0
                ? 'Remove this plant from its guilds before deleting it.'
                : `Delete plant ${selectedEntry.pick.inputLabel}`
            "
            @click="garden.removePlant(savedPlant.id)"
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
          v-if="!showDetail"
          type="button"
          class="selectable-row"
          :class="{ 'selectable-row-active': showEditor && isNew && !independent }"
          :aria-current="showEditor && isNew && !independent ? 'true' : undefined"
          @click="openEditor({ create: 'catalog' })"
        >
          <UiIcon
            name="add"
            class="size-7"
          />
          <span>New from catalog</span>
        </button>
        <button
          v-if="!showDetail"
          type="button"
          class="selectable-row"
          :aria-current="isNew && independent ? 'true' : undefined"
          :class="{ 'selectable-row-active': isNew && independent }"
          @click="openEditor({ create: 'custom' })"
        >
          <UiIcon
            name="add"
            class="size-7"
          />New custom species
        </button>
        <PlantGuildDetails
          v-if="selectedEntry"
          :entry="selectedEntry"
        />
      </section>

      <div
        v-if="showEditor"
        class="flex flex-col gap-3 min-w-0"
      >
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

      <div
        v-if="showEditor"
        class="flex flex-col gap-2 max-w-md min-w-0"
      >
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
