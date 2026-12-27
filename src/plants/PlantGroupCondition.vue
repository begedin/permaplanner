<script setup lang="ts">
  import { computed } from 'vue';
  import type { GardenThing } from '@/garden/gardenTypes';
  import { averagePlantVigor } from './guildPlantInstanceStatus';
  import GrowthPhaseIcon from './GrowthPhaseIcon.vue';
  import PlantVigorIcon from './PlantVigorIcon.vue';
  import UiIcon from '@/ui/uiIcons/UiIcon.vue';

  const props = defineProps<{ instances: readonly GardenThing[] }>();
  const maxPhaseIcons = 8;
  const phases = computed(() =>
    props.instances
      .slice(0, maxPhaseIcons)
      .flatMap(({ id, growthPhase }) =>
        growthPhase ? [{ id, phase: growthPhase }] : [],
      ),
  );
  const overflow = computed(() => Math.max(0, props.instances.length - maxPhaseIcons));
  const vigor = computed(() =>
    averagePlantVigor(props.instances.map((plant) => plant.vigor)),
  );
</script>

<template>
  <div
    v-if="phases.length || overflow || vigor"
    class="flex flex-row items-center gap-0.5 shrink-0"
    aria-label="Plant condition"
  >
    <GrowthPhaseIcon
      v-for="{ id, phase } in phases"
      :key="id"
      :phase="phase"
    />
    <UiIcon
      v-if="overflow"
      name="ellipsis"
      class="hidden size-4 shrink-0 text-ink-400 sm:block"
      :title="`${overflow} more plants`"
      aria-label="More plants"
    />
    <PlantVigorIcon
      v-if="vigor"
      :vigor="vigor"
      class="ml-1"
    />
  </div>
</template>
