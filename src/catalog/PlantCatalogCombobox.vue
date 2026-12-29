<script lang="ts" setup>
  import { ComboboxButton, ComboboxInput, ComboboxOption } from '@headlessui/vue';
  import { computed, nextTick, onMounted, ref } from 'vue';

  import AutoPositionedCombobox from '@/ui/AutoPositionedCombobox.vue';
  import UiIcon from '@/ui/uiIcons/UiIcon.vue';
  import type { PlantPick, PlantPickGroup } from './catalogPlantPick';

  const props = withDefaults(
    defineProps<{
      modelValue: PlantPick | null;
      groups: PlantPickGroup[];
      search: string;
      label?: string;
      openLabel?: string;
      placeholder?: string;
      autofocus?: boolean;
    }>(),
    {
      label: 'Species and cultivar',
      openLabel: 'Open plant list',
      placeholder: 'Search plants…',
    },
  );

  const emit = defineEmits<{
    'update:modelValue': [value: PlantPick | null];
    'update:search': [value: string];
    'open-change': [open: boolean];
    submit: [];
  }>();

  const inputRef = ref<{ $el: HTMLInputElement } | null>(null);
  onMounted(async () => {
    if (!props.autofocus) return;
    await nextTick();
    inputRef.value?.$el.focus();
    inputRef.value?.$el.select();
  });

  // Headless UI selects the active option on blur and Tab. Require an explicit choice.
  const leavingSearch = ref(false);
  const filteredPickGroups = computed(() => {
    const terms = props.search
      .toLowerCase()
      .split(/[\s,()·—]+/)
      .filter(Boolean);
    if (!terms.length) return props.groups;
    return props.groups
      .map((group) => ({
        ...group,
        picks: group.picks.filter((pick) =>
          terms.every((term) => pick.searchText.includes(term)),
        ),
      }))
      .filter((group) => group.picks.length);
  });

  const displayPickLabel = (p: unknown): string =>
    props.search || (p as PlantPick | null)?.inputLabel || '';
</script>

<template>
  <AutoPositionedCombobox
    :model-value="modelValue"
    by="id"
    @open-change="
      leavingSearch = false;
      emit('open-change', $event);
    "
    @update:model-value="!leavingSearch && emit('update:modelValue', $event)"
  >
    <template #label>
      {{ label }}
    </template>
    <template #anchor="{ open }">
      <div
        class="relative"
        @focusin="leavingSearch = false"
        @blur.capture="leavingSearch = true"
        @keydown.tab.capture="leavingSearch = true"
        @keydown.esc.capture="search && emit('update:search', '')"
      >
        <ComboboxInput
          ref="inputRef"
          class="w-full input-soft py-1 pl-2 pr-9 text-sm text-ink-800"
          :placeholder="placeholder"
          :display-value="displayPickLabel"
          @change="emit('update:search', ($event.target as HTMLInputElement).value)"
          @keydown.enter="
            if (!open) {
              $event.preventDefault();
              emit('submit');
            }
          "
        />
        <ComboboxButton
          type="button"
          class="btn-icon absolute inset-y-0 right-0 flex items-center px-2 text-ink-500 hover:text-ink-800"
          :aria-label="openLabel"
        >
          <UiIcon
            name="chevron-down"
            class="size-4"
          />
        </ComboboxButton>
      </div>
      <slot name="actions" />
    </template>
    <template #options>
      <template v-if="filteredPickGroups.length === 0">
        <div class="px-2 py-2 text-xs text-ink-500">No matches</div>
      </template>
      <template v-else>
        <div
          v-for="group in filteredPickGroups"
          :key="group.id"
          role="group"
          :aria-label="group.label"
        >
          <div
            aria-hidden="true"
            class="sticky top-0 z-10 border-b border-parchment-300/55 paper-chip px-2 py-1 text-left text-xs font-semibold text-ink-700"
          >
            {{ group.label }}
          </div>
          <ComboboxOption
            v-for="pick in group.picks"
            :key="pick.id"
            v-slot="{ active, selected: isSelected }"
            as="template"
            :value="pick"
          >
            <div
              :class="[
                'list-option wrap-anywhere',
                active && 'list-option-active',
                isSelected && 'list-option-selected',
              ]"
            >
              <span>{{ pick.rowLabel }}</span>
              <div
                v-if="pick.summary"
                class="text-xs font-normal text-ink-600"
              >
                {{ pick.summary }}
              </div>
            </div>
          </ComboboxOption>
        </div>
      </template>
    </template>
  </AutoPositionedCombobox>
</template>
