<script setup lang="ts">
  import { computed, ref, watch } from 'vue';
  import { useMediaQuery } from '@vueuse/core';
  import { useRoute, useRouter } from 'vue-router';
  import type { PlantPick } from '@/catalog/catalogPlantPick';
  import {
    creationLabels,
    newPlant,
    type PlantCreation,
    type PlantEditorMode,
  } from './newPlant';
  import PlantEditor from './PlantEditor.vue';
  import { useGardenStore } from '@/garden/useGardenStore';
  import type { UserPlant } from '@/garden/gardenTypes';
  import { usePlantInventoryStore } from './usePlantInventoryStore';
  import PlantCatalogCombobox from '@/catalog/PlantCatalogCombobox.vue';
  import AppPageHeader from '@/AppPageHeader.vue';
  import PlantGuildDetails from './PlantGuildDetails.vue';
  import UiIcon from '@/ui/uiIcons/UiIcon.vue';
  import GardenSaveButton from '@/session/GardenSaveButton.vue';

  const garden = useGardenStore();
  const inventory = usePlantInventoryStore();
  const route = useRoute();
  const router = useRouter();
  const compact = useMediaQuery('(width < 1024px)');
  const savedPlant = computed(() =>
    garden.plants.find((plant) => plant.id === route.query.plant),
  );
  const routeMode = computed<PlantEditorMode | 'inventory'>(() => {
    if (savedPlant.value) return 'edit';
    const { create } = route.query;
    return create === 'catalog' || create === 'custom' || create === 'cultivar'
      ? create
      : 'inventory';
  });
  const showDetail = computed(() => compact.value && routeMode.value !== 'inventory');
  const editorMode = computed(() =>
    routeMode.value === 'inventory' ? 'catalog' : routeMode.value,
  );
  const savedListOpen = ref(false);
  const editorSearch = ref('');
  const panel = ref<HTMLElement>();

  // Undo replaces every plant object, even when only a guild changed.
  const savedProfile = computed(() => JSON.stringify(savedPlant.value));
  const draftPlant = (): UserPlant => {
    const mode = editorMode.value;
    return mode === 'edit' ? JSON.parse(savedProfile.value) : newPlant(mode);
  };
  const draft = ref(draftPlant());
  watch([routeMode, savedProfile], ([mode], [previous]) => {
    // The first edit activates the catalog draft already visible on desktop.
    if (previous === 'inventory' && mode === 'catalog') return;
    draft.value = draftPlant();
    savedListOpen.value = false;
    editorSearch.value = '';
    if (panel.value) panel.value.scrollTop = 0;
  });

  const openEditor = (query: { plant: string } | { create: PlantCreation }) => {
    editorSearch.value = '';
    if (router.resolve({ query }).fullPath === route.fullPath) {
      draft.value = draftPlant();
      return;
    }
    router.push({
      query,
      state: { fromPlantInventory: routeMode.value === 'inventory' },
    });
  };

  const returnToInventory = () => {
    if (router.options.history.state.fromPlantInventory) router.back();
    else router.replace({ query: {} });
  };

  let mergedInto: string | undefined;
  watch(
    [() => route.query.plant, savedPlant],
    ([id, plant], [, previousPlant]) => {
      if (!id || plant) return;
      if (mergedInto) {
        router.replace({ query: { plant: mergedInto } });
        mergedInto = undefined;
        return;
      }
      // Going back on a stale history entry would trap Forward on that entry.
      if (previousPlant?.id === id) returnToInventory();
      else router.replace({ query: {} });
    },
    { immediate: true },
  );

  // Field edits keep the draft object. Navigation replaces it.
  watch(
    draft,
    (plant, previous) => {
      if (plant === previous && routeMode.value === 'inventory')
        openEditor({ create: 'catalog' });
    },
    { deep: true },
  );

  const savePlant = () => {
    garden.savePlant(draft.value);
    if (!savedPlant.value) router.replace({ query: { plant: draft.value.id } });
  };

  const selectedEntry = computed(() => inventory.byId.get(draft.value.id));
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
      if (pick?.kind !== 'saved') return;
      inventory.search = inventorySearch.value;
      openEditor({ plant: pick.plantId });
    },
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
    <div
      ref="panel"
      class="paper-card p-4 pb-16 scroll-pb-16 grid grid-cols-1 lg:grid-cols-[minmax(12rem,1fr)_minmax(16rem,1fr)_minmax(22rem,1.4fr)] items-start gap-5 flex-1 min-h-0 overflow-auto"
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
          >
            <PlantCatalogCombobox
              v-model="selectedPlant"
              v-model:search="inventorySearch"
              :groups="inventory.groups"
              open-label="Open saved plant list"
              label="Saved garden plant"
              placeholder="Search plants or guilds…"
              @vue:unmounted="savedListOpen = false"
              @open-change="savedListOpen = $event"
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
        <template v-if="!showDetail">
          <button
            v-for="(label, mode) in creationLabels"
            :key="mode"
            type="button"
            class="selectable-row"
            :class="{ 'selectable-row-active': !compact && editorMode === mode }"
            :aria-current="!compact && editorMode === mode ? 'true' : undefined"
            @click="openEditor({ create: mode })"
          >
            <UiIcon
              name="add"
              class="size-7"
            />{{ label }}
          </button>
        </template>
        <PlantGuildDetails
          v-if="selectedEntry"
          :entry="selectedEntry"
        />
      </section>

      <PlantEditor
        v-if="!compact || showDetail"
        v-model="draft"
        class="lg:col-span-2"
        :mode="editorMode"
        @save="savePlant"
        @adopted="mergedInto = $event === draft.id ? undefined : $event"
      />
    </div>
  </div>
</template>
