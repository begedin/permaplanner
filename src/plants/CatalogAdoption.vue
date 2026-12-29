<script setup lang="ts">
  import { computed, ref } from 'vue';
  import {
    catalogGroups,
    suggestedCatalogPicks,
    type PlantPick,
  } from '@/catalog/catalogPlantPick';
  import type { AdoptionField } from '@/catalog/catalogAdoption';
  import { formatMonthPeriod } from '@/catalog/plantCatalog';
  import { plantGuildGroupEnglishLabel, resolveUserPlant } from '@/catalog/resolvePlant';
  import PlantCatalogCombobox from '@/catalog/PlantCatalogCombobox.vue';
  import type { Plant, UserPlant } from '@/garden/gardenTypes';
  import { useGardenStore } from '@/garden/useGardenStore';
  import { usePlantInventoryStore } from './usePlantInventoryStore';
  import PlantIcon from './PlantIcon.vue';

  const props = defineProps<{ draft: UserPlant }>();
  const emit = defineEmits<{ cancel: []; adopted: [id: string] }>();
  const garden = useGardenStore();
  const inventory = usePlantInventoryStore();
  const search = ref('');
  const selected = ref<PlantPick | null>(null);
  const keep = ref<AdoptionField[]>([]);
  const suggestions = computed(() =>
    suggestedCatalogPicks(resolveUserPlant(props.draft)),
  );

  const select = (pick: PlantPick | null, query = '') => {
    search.value = query;
    selected.value = pick;
    keep.value = [];
  };

  const display = (value: Plant[AdoptionField]) => {
    if (Array.isArray(value)) return value.join(', ').replaceAll('_', ' ') || 'None';
    if (value && typeof value === 'object') return formatMonthPeriod(value);
    return value === null ? 'None' : (value ?? 'Unknown');
  };

  const preview = computed(() => {
    const target = selected.value?.selection;
    if (target?.kind !== 'catalog') return;
    return inventory.previewAdoption(props.draft, target, keep.value);
  });

  const confirm = () => {
    if (!preview.value) return;
    const id = garden.adoptCatalogEntry(preview.value.plan);
    if (id !== undefined) emit('adopted', id);
  };
</script>

<template>
  <div class="grid min-w-0 content-start gap-3 text-sm text-ink-800">
    <h3 class="font-medium text-base">Use catalog entry</h3>
    <PlantCatalogCombobox
      :model-value="selected"
      :search="search"
      :groups="catalogGroups"
      label="Search catalog"
      placeholder="Search species or cultivars…"
      @update:search="select(null, $event)"
      @update:model-value="select"
    />
    <div
      v-if="!selected && !search && suggestions.length"
      class="grid gap-1"
    >
      <p class="font-medium">Suggested matches</p>
      <button
        v-for="pick in suggestions"
        :key="pick.id"
        type="button"
        class="selectable-row text-left wrap-anywhere"
        @click="select(pick)"
      >
        {{ pick.inputLabel }}
      </button>
    </div>
    <template v-if="preview">
      <p v-if="preview.changes.length">
        Select the values to keep. All other fields use catalog defaults.
      </p>
      <div class="divide-y divide-parchment-300">
        <div
          v-for="change in preview.changes"
          :key="change.field"
          class="flex items-center justify-between gap-2 py-2"
        >
          <div class="min-w-0 wrap-anywhere">
            <p class="font-medium">{{ change.label }}</p>
            <p
              v-if="change.same"
              class="text-ink-600"
            >
              {{ display(change.before) }} · Same as catalog
            </p>
            <p
              v-else
              class="text-ink-600"
            >
              <span :class="keep.includes(change.field) && 'font-medium text-sage-800'">{{
                display(change.before)
              }}</span>
              →
              <span :class="keep.includes(change.field) && 'line-through'">{{
                display(change.after)
              }}</span>
            </p>
          </div>
          <label
            v-if="change.canKeep"
            class="flex items-center gap-1.5 py-2"
          >
            <input
              v-model="keep"
              type="checkbox"
              :value="change.field"
              :aria-label="'Keep ' + change.label.toLowerCase()"
              class="size-4 accent-sage-700"
            />
            Keep
          </label>
        </div>
      </div>
      <div
        class="rounded-lg bg-sage-100 p-3 grid gap-1 wrap-anywhere"
        aria-live="polite"
      >
        <div class="flex items-center gap-2 font-medium">
          <PlantIcon
            class="size-9 shrink-0"
            :plant="preview.result"
          />
          {{ plantGuildGroupEnglishLabel(preview.result) }} ·
          {{ preview.origin }}
        </div>
        <p v-if="preview.plan.affectedIds.size > 1">
          Combine {{ preview.plan.affectedIds.size }} saved profiles into one. Combined
          total of {{ preview.count }} {{ preview.count === 1 ? 'plant' : 'plants' }} in
          {{ preview.guilds.length }}
          {{ preview.guilds.length === 1 ? 'guild' : 'guilds' }}.
          <span class="block text-ink-600">{{ preview.guilds.join(', ') }}</span>
        </p>
        <p v-if="preview.plan.separateIds.length">
          {{ preview.otherCount }}
          {{
            preview.otherCount === 1
              ? 'plant in another profile stays'
              : 'plants in other profiles stay'
          }}
          separate.
        </p>
        <p v-if="preview.plan.unchanged">These choices match the saved profile.</p>
        <p v-else-if="preview.origin === 'custom'">
          If you keep the cultivar name, this plant stays a custom cultivar of the
          selected species.
        </p>
      </div>
    </template>
    <div class="bottom-0 flex gap-2 py-3 in-[dialog]:sticky in-[dialog]:bg-parchment-50">
      <button
        type="button"
        class="btn-soft px-3 py-1.5"
        @click="emit('cancel')"
      >
        Cancel
      </button>
      <button
        v-if="preview"
        type="button"
        class="btn-soft-muted btn-soft-sm flex-1 px-3 py-1.5 disabled:opacity-50"
        :disabled="preview.plan.unchanged"
        @click="confirm"
      >
        Confirm catalog link
      </button>
    </div>
  </div>
</template>
