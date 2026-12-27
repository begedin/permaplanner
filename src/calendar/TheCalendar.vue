<script setup lang="ts">
  import { storeToRefs } from 'pinia';
  import { useMediaQuery } from '@vueuse/core';
  import { LayoutGroup, motion } from 'motion-v';
  import { computed } from 'vue';
  import { useRoute } from 'vue-router';
  import ObservationFeed from '@/observations/ObservationFeed.vue';
  import { useGardenSessionStore } from '@/session/useGardenSessionStore';

  import { formatSpeciesCounts } from './calendarGardenPlants';
  import CalendarSpeciesCard from './CalendarSpeciesCard.vue';
  import CalendarTabHeader from './CalendarTabHeader.vue';
  import PlantGroupCondition from '@/plants/PlantGroupCondition.vue';
  import GuildCardSectionLabel from '@/ui/GuildCardSectionLabel.vue';
  import PlantIcon from '@/plants/PlantIcon.vue';
  import PlantPhenologyCalendar from './PlantPhenologyCalendar.vue';
  import { formatPhenologySummary } from '@/catalog/plantCatalog';
  import { useCalendarSearchStore } from './useCalendarSearchStore';
  import { useCalendarSelection } from './useCalendarSelection';

  const calendarSidebarWidth = '20rem';

  const gardenLayoutTransition = {
    layout: { type: 'spring', stiffness: 400, damping: 38 },
  } as const;

  const { selectedSpeciesId, selectSpecies } = useCalendarSelection();
  const { searchQuery, speciesRows, filteredSpeciesRows, hasSearchQuery } = storeToRefs(
    useCalendarSearchStore(),
  );

  const route = useRoute();
  const session = useGardenSessionStore();
  const showPlants = computed(
    () => !!selectedSpeciesId.value || route.query.view === 'plants',
  );
  const isMdUp = useMediaQuery('(min-width: 768px)');
  const showMobileDetail = computed(() => Boolean(selectedSpeciesId.value));

  const selectedSpeciesRow = computed(() =>
    speciesRows.value.find((row) => row.speciesId === selectedSpeciesId.value),
  );

  const asideMotionStyle = computed((): Record<string, string> => {
    if (!isMdUp.value) {
      return {};
    }
    if (selectedSpeciesId.value) {
      return {
        flex: `0 0 ${calendarSidebarWidth}`,
        width: calendarSidebarWidth,
        maxWidth: calendarSidebarWidth,
      };
    }
    return { flex: '1 1 0%', minWidth: '0' };
  });

  const detailMotionStyle = computed((): Record<string, string> => {
    if (!isMdUp.value) {
      return {};
    }
    if (selectedSpeciesId.value) {
      return { flex: '1 1 0%', minWidth: '0' };
    }
    return { flex: '0 0 0%', width: '0%', minWidth: '0', overflow: 'hidden' };
  });
</script>

<template>
  <div class="flex flex-col h-full min-h-0 bg-parchment-100/50">
    <CalendarTabHeader
      v-model:search-query="searchQuery"
      :show-search="showPlants"
    />
    <nav
      aria-label="Calendar views"
      class="flex gap-3 border-b border-parchment-300 px-4 py-2 text-sm"
    >
      <RouterLink
        to="/calendar"
        :aria-current="!showPlants ? 'page' : undefined"
        :class="{ 'font-semibold underline': !showPlants }"
        >Observations</RouterLink
      >
      <RouterLink
        to="/calendar?view=plants"
        :aria-current="showPlants ? 'page' : undefined"
        :class="{ 'font-semibold underline': showPlants }"
        >Plant calendar</RouterLink
      >
    </nav>
    <ObservationFeed
      v-if="!showPlants"
      :key="session.gardenId"
    />

    <div
      v-else-if="speciesRows.length === 0"
      class="p-4 text-ink-600 text-sm"
    >
      No plants in your guilds yet. Add plants on the
      <RouterLink
        class="link-soft"
        to="/guilds"
      >
        Guilds
      </RouterLink>
      tab.
    </div>

    <div
      v-else-if="filteredSpeciesRows.length === 0 && hasSearchQuery"
      class="p-4 text-ink-600 text-sm"
    >
      No plants match “{{ searchQuery.trim() }}”.
    </div>

    <div
      v-else
      class="flex flex-1 min-h-0 min-w-0 overflow-hidden"
    >
      <LayoutGroup>
        <div class="flex flex-1 min-h-0 min-w-0">
          <motion.aside
            v-if="!showMobileDetail || isMdUp"
            layout
            layout-scroll
            :initial="false"
            :layout-dependency="selectedSpeciesId"
            :transition="gardenLayoutTransition"
            class="flex flex-col min-h-0 min-w-0 border-r border-parchment-400/60 paper-surface w-full md:shrink-0"
            :style="asideMotionStyle"
            aria-label="Garden plants"
          >
            <motion.div
              layout
              :initial="false"
              :layout-dependency="selectedSpeciesId"
              :transition="gardenLayoutTransition"
              class="calendar-list flex-1 min-h-0 overflow-x-hidden overflow-y-auto p-2 grid gap-2"
              :class="
                selectedSpeciesId
                  ? 'grid-cols-1 auto-rows-min'
                  : 'grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 items-stretch'
              "
            >
              <motion.div
                v-for="row in filteredSpeciesRows"
                :key="row.speciesId"
                layout
                :initial="false"
                class="min-w-0"
                :class="{ 'h-full': !selectedSpeciesId }"
              >
                <CalendarSpeciesCard
                  :row="row"
                  :search-query="searchQuery"
                  :fill-cell="!selectedSpeciesId"
                  :selected="selectedSpeciesId === row.speciesId"
                  @select="selectSpecies"
                />
              </motion.div>
            </motion.div>
          </motion.aside>

          <motion.section
            layout
            :initial="false"
            :layout-dependency="selectedSpeciesId"
            :transition="gardenLayoutTransition"
            class="min-h-0 min-w-0 flex-col overflow-hidden"
            :class="[showMobileDetail ? 'flex' : 'hidden md:flex']"
            :style="detailMotionStyle"
            aria-label="Plant calendar details"
          >
            <div
              v-if="selectedSpeciesId && selectedSpeciesRow"
              class="flex flex-1 min-h-0 flex-col gap-4 p-4 overflow-y-auto"
            >
              <div class="flex flex-row items-center gap-2">
                <PlantIcon
                  class="size-10 shrink-0"
                  :plant="selectedSpeciesRow"
                />
                <div class="min-w-0">
                  <h2 class="text-lg font-medium text-ink-800 truncate">
                    {{ selectedSpeciesRow.name }}
                  </h2>
                  <p class="text-sm text-ink-500">
                    {{
                      formatSpeciesCounts(
                        selectedSpeciesRow.cultivarCount,
                        selectedSpeciesRow.plantCount,
                      )
                    }}
                    in your garden
                  </p>
                </div>
              </div>

              <PlantPhenologyCalendar
                :season-groups="selectedSpeciesRow.seasonGroups"
                calendar-aria-label="Aggregated harvest and bloom by month"
              />

              <div class="flex flex-col gap-3">
                <GuildCardSectionLabel>Cultivars</GuildCardSectionLabel>
                <article
                  v-for="group in selectedSpeciesRow.seasonGroups"
                  :key="group.resolved.id"
                  class="paper-card p-3 flex flex-col gap-2"
                  :aria-label="group.cultivarLabel"
                >
                  <div class="flex flex-row items-center gap-2 min-w-0">
                    <PlantIcon
                      class="size-8 shrink-0"
                      :plant="group.resolved"
                    />
                    <div class="min-w-0 flex-1 flex flex-col gap-0">
                      <span class="truncate text-sm font-medium text-ink-800">
                        {{ group.cultivarLabel }}
                      </span>
                      <span
                        v-if="formatPhenologySummary(group.phenology)"
                        class="text-[10px] leading-tight text-ink-500"
                      >
                        {{ formatPhenologySummary(group.phenology) }}
                      </span>
                    </div>
                    <PlantGroupCondition :instances="group.instances" />
                  </div>
                  <p class="text-xs text-ink-500">
                    {{ group.count }}
                    {{ group.count === 1 ? 'plant' : 'plants' }} in guilds
                  </p>
                  <PlantPhenologyCalendar
                    :season-groups="[group]"
                    :calendar-aria-label="`${group.cultivarLabel} harvest and bloom by month`"
                  />
                </article>
              </div>
            </div>
          </motion.section>
        </div>
      </LayoutGroup>
    </div>
  </div>
</template>
