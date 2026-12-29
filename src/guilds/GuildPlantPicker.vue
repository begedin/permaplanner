<script setup lang="ts">
  import { computed, ref } from 'vue';
  import PlantCatalogCombobox from '@/catalog/PlantCatalogCombobox.vue';
  import { defaultCatalogPick, type PlantPick } from '@/catalog/catalogPlantPick';
  import type { Guild, PlantSelection, UserPlant } from '@/garden/gardenTypes';
  import { useGardenStore } from '@/garden/useGardenStore';
  import { creationLabels, newPlant, type PlantEditorMode } from '@/plants/newPlant';
  import PlantEditor from '@/plants/PlantEditor.vue';
  import { usePlantInventoryStore } from '@/plants/usePlantInventoryStore';
  import type { GuildPlantGroupRow } from './guildPlantGroups';

  const props = defineProps<{
    guild: Pick<Guild, 'id' | 'name'>;
    row?: GuildPlantGroupRow;
  }>();
  const emit = defineEmits<{ close: [] }>();
  const garden = useGardenStore();
  const inventory = usePlantInventoryStore();
  const search = ref('');
  const selectedPick = ref<PlantPick | null>(
    props.row
      ? (inventory.picks.byId.get(props.row.plantId)?.guild ?? null)
      : defaultCatalogPick,
  );
  const selection = computed(() =>
    search.value ? undefined : selectedPick.value?.selection,
  );
  const editor = ref<{ mode: PlantEditorMode; draft: UserPlant }>();
  const dialog = ref<HTMLDialogElement>();
  const guildName = computed(() => props.guild.name || 'Unnamed guild');

  const replacementScope = computed(() => {
    const count = props.row?.count;
    return `${count} ${count === 1 ? 'plant' : 'plants'} in ${guildName.value} only`;
  });

  const editProfile = () => {
    const saved = garden.plants.find((plant) => plant.id === props.row?.plantId);
    if (saved) editor.value = { mode: 'edit', draft: JSON.parse(JSON.stringify(saved)) };
  };

  const assignPlant = (plant: PlantSelection | undefined) => {
    if (!plant) return;
    if (props.row) {
      garden.replaceGuildPlants(
        props.guild.id,
        props.row.instances.map((thing) => thing.id),
        plant,
      );
    } else {
      garden.addPlantToGuild(props.guild.id, plant);
    }
    emit('close');
  };

  const save = () => {
    if (!editor.value) return;
    const { mode, draft } = editor.value;
    if (mode === 'edit') {
      garden.savePlant(draft);
      emit('close');
    } else {
      assignPlant({ kind: 'new', plant: draft });
    }
  };
</script>

<template>
  <div
    class="grid w-full min-w-0 gap-2 border-b border-blossom-300 py-2 text-sm"
    :aria-label="row ? 'Edit guild plant' : 'Add guild plant'"
  >
    <template v-if="row">
      <button
        type="button"
        class="btn-soft px-2 py-1 text-left wrap-anywhere"
        @click="editProfile"
      >
        Edit saved plant · {{ inventory.picks.byId.get(row.plantId)?.saved.inputLabel }}
      </button>
      <p class="text-xs wrap-anywhere">Or replace {{ replacementScope }}.</p>
    </template>
    <PlantCatalogCombobox
      v-model:search="search"
      :model-value="selectedPick"
      :groups="inventory.picks.guildGroups"
      :autofocus="!!row"
      @update:model-value="
        selectedPick = $event;
        search = '';
      "
      @submit="assignPlant(selection)"
    >
      <template #actions>
        <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          <button
            v-for="mode in ['custom', 'cultivar'] as const"
            :key="mode"
            class="link-soft text-xs text-sage-800 underline underline-offset-2 py-1.5"
            type="button"
            @click="editor = { mode, draft: newPlant(mode, search) }"
          >
            {{ creationLabels[mode] }}
          </button>
          <div class="ml-auto flex gap-1">
            <button
              type="button"
              class="btn-soft-muted btn-soft-sm disabled:opacity-50 py-1 px-2"
              :disabled="!selection"
              :aria-label="row ? 'Save plant in guild' : 'Add to guild'"
              @click.stop="assignPlant(selection)"
            >
              {{ row ? 'Save' : 'Add' }}
            </button>
            <button
              type="button"
              class="btn-soft-secondary btn-soft-sm py-1 px-2"
              :aria-label="row ? 'Cancel editing plant' : 'Cancel adding plant'"
              @click.stop="emit('close')"
            >
              Cancel
            </button>
          </div>
        </div>
      </template>
    </PlantCatalogCombobox>

    <dialog
      v-if="editor"
      ref="dialog"
      :aria-label="
        editor.mode === 'edit' ? 'Edit saved plant' : creationLabels[editor.mode]
      "
      class="m-auto w-[min(48rem,96vw)] max-h-[92dvh] overflow-y-auto scroll-pb-16 rounded-xl border border-parchment-400 bg-parchment-50 px-4 pt-4 text-ink-800 shadow-lg backdrop:bg-black/30"
      @vue:mounted="dialog?.showModal()"
      @close="editor = undefined"
    >
      <PlantEditor
        v-model="editor.draft"
        :mode="editor.mode"
        :create-label="row ? 'Create and replace' : 'Create and add'"
        @save="save"
        @adopted="emit('close')"
      >
        <template #scope>
          <p class="text-sm wrap-anywhere">
            <template v-if="row">Replace {{ replacementScope }}.</template>
            <template v-else>Add one plant to {{ guildName }}.</template>
          </p>
        </template>
        <template #cancel>
          <button
            type="button"
            class="btn-soft px-3 py-1.5"
            @click="dialog?.close()"
          >
            Cancel
          </button>
        </template>
      </PlantEditor>
    </dialog>
  </div>
</template>
