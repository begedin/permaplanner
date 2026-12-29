<script setup lang="ts">
  import { computed } from 'vue';
  import { latestObservation, observationTypeLabels } from '@/observations/observations';
  import { routeNames } from '@/router';
  import { GROWTH_PHASE_LABEL, PLANT_VIGOR_LABEL } from './guildPlantInstanceStatus';
  import type { PlantInventoryEntry } from './usePlantInventoryStore';

  const props = defineProps<{ entry: PlantInventoryEntry }>();
  const guilds = computed(() =>
    props.entry.guilds.map(({ id, name, individuals }) => ({
      id,
      name,
      individuals: individuals.map(({ id, vigor, growthPhase, observations }) => ({
        id,
        condition: vigor ? PLANT_VIGOR_LABEL[vigor] : 'No condition',
        phase: growthPhase ? GROWTH_PHASE_LABEL[growthPhase] : 'No growth phase',
        latest: latestObservation(observations),
      })),
    })),
  );
</script>

<template>
  <section
    aria-labelledby="selected-plant"
    class="grid min-w-0 gap-3 border-t border-parchment-300 pt-3 wrap-anywhere"
  >
    <div>
      <h2
        id="selected-plant"
        class="font-medium text-ink-800"
      >
        {{ entry.pick.inputLabel }}
      </h2>
      <p class="text-sm text-ink-600">
        {{ entry.count }} {{ entry.count === 1 ? 'plant' : 'plants' }} ·
        {{ entry.origin }}
      </p>
    </div>
    <p
      v-if="!entry.count"
      class="text-sm text-ink-600"
    >
      No plants in guilds yet.
    </p>
    <section
      v-for="guild in guilds"
      :key="guild.id"
      :aria-label="guild.name"
      class="paper-inset rounded-lg px-3 py-2 text-sm"
    >
      <h3 class="font-medium">
        <RouterLink
          class="link-soft text-sage-800 underline underline-offset-2"
          :to="{ name: routeNames.guildsDetail, params: { guildId: guild.id } }"
        >
          {{ guild.name }} <span aria-hidden="true">→</span>
        </RouterLink>
      </h3>
      <ol class="divide-y divide-parchment-300">
        <li
          v-for="({ id, condition, phase, latest }, index) in guild.individuals"
          :key="id"
          class="py-2 last:pb-0"
        >
          <p class="text-ink-800">
            <span class="font-medium">#{{ index + 1 }}</span> · {{ condition }} ·
            {{ phase }}
          </p>
          <p class="mt-1 text-xs text-ink-600">
            <template v-if="latest">
              <span class="sr-only">Latest observation</span>
              <time :datetime="latest.date">{{ latest.date }}</time> ·
              {{ observationTypeLabels[latest.type] }} · {{ latest.text }}
            </template>
            <template v-else>No observations</template>
          </p>
        </li>
      </ol>
    </section>
  </section>
</template>
