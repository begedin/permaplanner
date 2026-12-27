<script lang="ts" setup>
  import { computed } from 'vue';

  import type { PlantSeasonGroup } from '@/garden/plantSeasonGroups';
  import { seasonCalendarMonths } from '@/plants/plantGroupTooltips';
  import GuildCardSectionLabel from '@/ui/GuildCardSectionLabel.vue';

  const props = defineProps<{
    seasonGroups: PlantSeasonGroup[];
    calendarAriaLabel: string;
    showSectionLabel?: boolean;
    compact?: boolean;
  }>();

  const months = computed(() => seasonCalendarMonths(props.seasonGroups));

  const seasonRows = [
    { aspect: 'harvest', label: 'Harvest', ariaLabel: 'Harvest by month' },
    { aspect: 'blooming', label: 'Bloom', ariaLabel: 'Blooming by month' },
  ] as const;

  const monthColors = [
    'bg-parchment-300',
    'bg-sage-100',
    'bg-sage-200',
    'bg-sage-300',
    'bg-sage-400',
    'bg-sage-500',
  ];
</script>

<template>
  <div
    class="flex flex-col w-full min-w-0 shrink-0"
    :class="compact ? 'gap-0.5' : 'gap-1'"
    :aria-label="calendarAriaLabel"
  >
    <GuildCardSectionLabel v-if="showSectionLabel"> Season </GuildCardSectionLabel>
    <div
      class="flex flex-row items-end gap-1 w-full"
      aria-label="Months"
    >
      <span
        class="shrink-0"
        :class="compact ? 'w-9' : 'w-11'"
        aria-hidden="true"
      />
      <div
        class="flex flex-row flex-1 min-w-0"
        :class="compact ? 'gap-px' : 'gap-0.5'"
      >
        <span
          v-for="month in months"
          :key="month.label"
          class="flex-1 min-w-0 text-center leading-none font-medium text-ink-500"
          :class="compact ? 'text-[8px]' : 'text-[10px]'"
          :title="month.title"
        >
          {{ month.label }}
        </span>
      </div>
    </div>
    <div
      v-for="{ aspect, label, ariaLabel } in seasonRows"
      :key="aspect"
      class="flex flex-row items-center w-full"
      :class="compact ? 'gap-0.5' : 'gap-1'"
      role="group"
      :aria-label="ariaLabel"
    >
      <span
        class="text-ink-500 shrink-0"
        :class="compact ? 'text-[8px] w-9' : 'text-[10px] w-11'"
      >
        {{ label }}
      </span>
      <div
        class="flex flex-row flex-1 min-w-0"
        :class="compact ? 'gap-px' : 'gap-0.5'"
        role="list"
      >
        <div
          v-for="month in months"
          :key="month.label"
          role="listitem"
          class="flex-1 min-w-0 rounded-md border border-parchment-400/50"
          :class="[
            compact ? 'h-2' : 'h-3',
            monthColors[Math.min(month[aspect].count, monthColors.length - 1)],
          ]"
          :title="month[aspect].title"
        />
      </div>
    </div>
  </div>
</template>
