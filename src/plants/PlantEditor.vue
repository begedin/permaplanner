<script setup lang="ts">
  import { computed, ref, watch } from 'vue';
  import {
    catalogGroups,
    catalogPick,
    speciesGroup,
    type PlantPick,
  } from '@/catalog/catalogPlantPick';
  import type { PlantEditorMode } from './newPlant';
  import {
    GuildFunction,
    GuildLayer,
    type PlantOverrideFields,
    type UserPlant,
  } from '@/garden/gardenTypes';
  import CatalogAdoption from './CatalogAdoption.vue';
  import {
    plantOrigin,
    resolveUserPlant,
    sameChoices,
    traitSlot,
    type PlantTrait,
  } from '@/catalog/resolvePlant';
  import { usePlantInventoryStore } from './usePlantInventoryStore';
  import { PLANT_ICON_IDS } from './plantIcons/iconIds';
  import PlantCatalogCombobox from '@/catalog/PlantCatalogCombobox.vue';
  import PlantIcon from './PlantIcon.vue';
  import PlantTraitChoices from './PlantTraitChoices.vue';
  import PlantProfileFields from './PlantProfileFields.vue';
  import RestoreDefault from './RestoreDefault.vue';

  const draft = defineModel<UserPlant>({ required: true });
  const props = defineProps<{ mode: PlantEditorMode; createLabel?: string }>();
  const emit = defineEmits<{ save: []; adopted: [id: string] }>();
  const adopting = ref(false);
  const form = ref<HTMLFormElement>();
  const inventory = usePlantInventoryStore();
  const entry = computed(() =>
    props.mode === 'edit' ? inventory.byId.get(draft.value.id) : undefined,
  );
  const editingCustom = computed(() => entry.value?.origin === 'custom');
  const localCultivar = computed(
    () =>
      props.mode === 'cultivar' ||
      (editingCustom.value &&
        !draft.value.cultivarId &&
        !!catalogPick(draft.value.speciesId, null)),
  );
  const requiresSpeciesName = computed(
    () =>
      props.mode === 'custom' ||
      (editingCustom.value && draft.value.speciesId === 'unknown'),
  );
  const defaults = computed(() => {
    const { id, speciesId, cultivarId } = draft.value;
    return resolveUserPlant({ id, speciesId, cultivarId });
  });
  const resolvedPreview = computed(() => resolveUserPlant(draft.value));

  type OverrideSlot = 'speciesOverride' | 'cultivarOverride';
  const setOverride = <K extends keyof PlantOverrideFields>(
    slot: OverrideSlot,
    field: K,
    value?: PlantOverrideFields[K],
  ) => {
    const fields = { ...draft.value[slot] };
    if (value === undefined) delete fields[field];
    else fields[field] = value;
    draft.value[slot] = Object.keys(fields).length ? fields : undefined;
  };

  const search = ref('');
  watch(draft, () => {
    search.value = '';
    adopting.value = false;
  });
  const selected = computed(() => {
    const { speciesId, cultivarId } = draft.value;
    if (localCultivar.value) {
      return (
        speciesGroup.picks.find((pick) => pick.selection.speciesId === speciesId) ?? null
      );
    }
    return catalogPick(speciesId, cultivarId) ?? null;
  });

  const selectPlant = (option: PlantPick | null) => {
    const pick = option?.selection;
    if (pick?.kind !== 'catalog') return;
    search.value = '';
    draft.value.speciesId = pick.speciesId;
    draft.value.cultivarId = pick.cultivarId;
  };

  const hasOverride = (field: PlantTrait) =>
    draft.value.speciesOverride?.[field] !== undefined ||
    draft.value.cultivarOverride?.[field] !== undefined;
  const restoreTrait = (field: PlantTrait) => {
    setOverride('speciesOverride', field);
    setOverride('cultivarOverride', field);
  };

  const setTrait = <K extends PlantTrait>(
    field: K,
    value: NonNullable<PlantOverrideFields[K]>,
  ) => {
    const inherited = defaults.value[field];
    const same =
      Array.isArray(value) && Array.isArray(inherited)
        ? sameChoices(value, inherited)
        : value === inherited;
    if (same) return restoreTrait(field);

    setOverride(traitSlot(draft.value, field), field, value);
  };

  const nameOverride = (slot: OverrideSlot) =>
    computed({
      get: () => draft.value[slot]?.name ?? '',
      set: (name: string) => setOverride(slot, 'name', name || undefined),
    });
  const customSpeciesName = nameOverride('speciesOverride');
  const customCultivarName = nameOverride('cultivarOverride');

  const canSave = computed(() => {
    if (search.value) return false;
    if (localCultivar.value) return !!selected.value && !!customCultivarName.value.trim();
    return !requiresSpeciesName.value || !!customSpeciesName.value.trim();
  });
</script>
<template>
  <form
    ref="form"
    class="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[minmax(16rem,1fr)_minmax(22rem,1.4fr)]"
    @submit.prevent="!adopting && canSave && emit('save')"
  >
    <div class="flex flex-col gap-3 min-w-0">
      <h2 class="text-ink-800 font-medium wrap-anywhere">
        <template v-if="entry">Edit {{ entry.pick.inputLabel }}</template>
        <template v-else-if="mode === 'cultivar'">Custom cultivar</template>
        <template v-else-if="mode === 'custom'">Custom species</template>
        <template v-else>Catalog</template>
      </h2>
      <p
        v-if="entry"
        class="rounded-lg bg-sage-100 px-3 py-2 text-sm text-ink-800 wrap-anywhere"
      >
        <template v-if="entry.count">
          {{ adopting ? 'Current profile covers' : 'Changes affect' }}
          {{ entry.count }} {{ entry.count === 1 ? 'plant' : 'plants' }} in
          {{ entry.guilds.length }} {{ entry.guilds.length === 1 ? 'guild' : 'guilds' }}.
          <span class="block text-ink-600">{{
            entry.guilds.map((guild) => guild.name).join(', ')
          }}</span>
        </template>
        <template v-else-if="adopting">No guild uses this profile.</template>
        <template v-else
          >Changes affect only this saved plant. No guild uses it.</template
        >
      </p>
      <slot
        v-else
        name="scope"
      />
      <template v-if="!adopting">
        <button
          v-if="editingCustom"
          type="button"
          class="btn-soft px-3 py-2 text-sm"
          @click="form?.reportValidity() && (adopting = true)"
        >
          Use catalog entry
        </button>
        <PlantCatalogCombobox
          v-if="localCultivar || (!editingCustom && mode !== 'custom')"
          :model-value="selected"
          :search="search"
          :groups="localCultivar ? [speciesGroup] : catalogGroups"
          :label="localCultivar ? 'Catalog species' : 'Catalog species and cultivar'"
          :placeholder="localCultivar ? 'Select a species…' : undefined"
          @update:search="
            search = $event;
            if (mode === 'cultivar') draft.speciesId = 'unknown';
          "
          @update:model-value="selectPlant"
        />
        <div class="grid gap-1">
          <label class="flex flex-col gap-1">
            <span class="text-ink-800">{{
              requiresSpeciesName ? 'Species name' : 'Custom species name (optional)'
            }}</span>
            <input
              v-model.trim="customSpeciesName"
              class="p-1 input-soft text-ink-800"
              :placeholder="
                requiresSpeciesName ? 'Enter a name' : 'Uses catalog name if empty'
              "
              :required="requiresSpeciesName"
            />
          </label>
          <RestoreDefault
            v-if="selected && customSpeciesName"
            field="species name"
            class="justify-self-start"
            @click="customSpeciesName = ''"
          />
        </div>
        <div class="grid gap-1">
          <label class="flex flex-col gap-1">
            <span class="text-ink-800">{{
              localCultivar ? 'Cultivar name' : 'Custom cultivar label (optional)'
            }}</span>
            <input
              v-model.trim="customCultivarName"
              class="p-1 input-soft text-ink-800"
              :required="localCultivar"
              :placeholder="
                localCultivar
                  ? 'Enter a name'
                  : defaults.cultivar
                    ? 'Uses catalog cultivar if empty'
                    : 'Optional'
              "
            />
          </label>
          <RestoreDefault
            v-if="defaults.cultivar && customCultivarName"
            field="cultivar name"
            class="justify-self-start"
            @click="customCultivarName = ''"
          />
        </div>
        <PlantProfileFields
          :key="draft.id"
          v-model="draft.profile"
          :defaults="defaults"
        />
      </template>
    </div>

    <CatalogAdoption
      v-if="adopting && entry"
      :draft="draft"
      @cancel="adopting = false"
      @adopted="
        adopting = false;
        emit('adopted', $event);
      "
    />
    <div
      v-else
      class="flex flex-col gap-2 max-w-md min-w-0"
    >
      <div class="flex flex-row items-center gap-2">
        <PlantIcon
          class="w-14 h-14 shrink-0 border border-parchment-300/55 rounded-xl"
          :plant="resolvedPreview"
        />
        <p class="text-sm text-ink-600 wrap-anywhere">
          {{ resolvedPreview.cultivar || resolvedPreview.name }} ·
          {{ mode === 'cultivar' ? 'custom' : plantOrigin(draft) }}
        </p>
      </div>

      <div class="flex flex-col gap-1">
        <div class="flex items-center justify-between">
          <span class="text-ink-800">Icon</span>
          <RestoreDefault
            v-if="hasOverride('iconId')"
            field="icon"
            @click="restoreTrait('iconId')"
          />
        </div>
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

      <PlantTraitChoices
        title="Guild Functions"
        :options="GuildFunction"
        :value="[...new Set(resolvedPreview.functions)]"
        @update:value="setTrait('functions', $event)"
      >
        <RestoreDefault
          v-if="hasOverride('functions')"
          field="functions"
          @click="restoreTrait('functions')"
        />
      </PlantTraitChoices>
      <PlantTraitChoices
        title="Guild Layers"
        :options="GuildLayer"
        :value="[...new Set(resolvedPreview.layers)]"
        @update:value="setTrait('layers', $event)"
      >
        <RestoreDefault
          v-if="hasOverride('layers')"
          field="layers"
          @click="restoreTrait('layers')"
        />
      </PlantTraitChoices>
    </div>
    <div
      v-if="!adopting"
      class="flex gap-2 lg:col-start-2 max-w-md"
      :class="{
        'sticky bottom-0 bg-parchment-50 py-3 border-t border-parchment-300':
          $slots.cancel,
      }"
    >
      <slot name="cancel" />
      <button
        type="submit"
        class="flex-1 px-3 py-1.5 btn-soft-muted btn-soft-sm text-sm disabled:opacity-50"
        :disabled="!canSave"
      >
        {{ mode === 'edit' ? 'Apply changes' : (createLabel ?? 'Create') }}
      </button>
    </div>
  </form>
</template>
