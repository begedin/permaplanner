<script setup lang="ts">
  import { CATALOG_MONTH_LABELS, formatMonthPeriod } from '@/catalog/plantCatalog';
  import type { Plant, UserPlant } from '@/garden/gardenTypes';
  import RestoreDefault from './RestoreDefault.vue';

  defineProps<{ defaults: Plant }>();
  const profile = defineModel<UserPlant['profile']>();
  const seasons = { blooming: 'Bloom', harvest: 'Harvest' } as const;
  const growth = {
    spreadM: 'Mature width (m)',
    maturityYears: 'Years to maturity',
  } as const;

  const update = (patch: UserPlant['profile']) => {
    const fields = { ...profile.value, ...patch };
    profile.value = Object.values(fields).some((value) => value !== undefined)
      ? fields
      : undefined;
  };

  const changeGrowth = (key: keyof typeof growth, input: HTMLInputElement) => {
    update({ [key]: input.value ? input.valueAsNumber : undefined });
  };

  const vPositive = (input: HTMLInputElement) => {
    input.setCustomValidity(
      input.valueAsNumber <= 0 ? 'Enter a value greater than zero.' : '',
    );
  };

  const changeSeason = (
    key: keyof typeof seasons,
    edge: 'start' | 'end',
    value: string,
  ) => {
    if (!value || value === 'none') {
      update({ [key]: value ? null : undefined });
      return;
    }
    const month = Number(value);
    const period = profile.value?.[key] ?? { start: month, end: month };
    update({ [key]: { ...period, [edge]: month } });
  };
</script>

<template>
  <fieldset class="grid gap-3 text-sm">
    <legend class="mb-2 text-base font-medium">Seasons and growth</legend>
    <div
      v-for="(label, key) in seasons"
      :key="key"
      class="grid grid-cols-2 gap-2"
    >
      <label class="grid gap-1">
        {{ label }} start
        <select
          class="input-soft min-w-0 p-1"
          :value="profile?.[key] === null ? 'none' : (profile?.[key]?.start ?? '')"
          @change="changeSeason(key, 'start', ($event.target as HTMLSelectElement).value)"
        >
          <option value="">
            {{
              defaults[key] ? 'Default · ' + formatMonthPeriod(defaults[key]) : 'Unknown'
            }}
          </option>
          <option value="none">None</option>
          <option
            v-for="(month, index) in CATALOG_MONTH_LABELS"
            :key="month"
            :value="index + 1"
          >
            {{ month }}
          </option>
        </select>
      </label>
      <label
        v-if="profile?.[key]"
        class="grid gap-1"
      >
        {{ label }} end
        <select
          class="input-soft p-1"
          :value="profile[key].end"
          @change="changeSeason(key, 'end', ($event.target as HTMLSelectElement).value)"
        >
          <option
            v-for="(month, index) in CATALOG_MONTH_LABELS"
            :key="month"
            :value="index + 1"
          >
            {{ month }}
          </option>
        </select>
      </label>
      <RestoreDefault
        v-if="profile?.[key] !== undefined"
        :field="label.toLowerCase() + ' months'"
        class="col-span-2 justify-self-start"
        @click="update({ [key]: undefined })"
      />
    </div>
    <div class="grid grid-cols-2 gap-2">
      <div
        v-for="(label, key) in growth"
        :key="key"
        class="grid content-start gap-1"
      >
        <label class="grid gap-1">
          {{ label }}
          <input
            v-positive
            type="number"
            step="any"
            class="min-w-0 input-soft p-1"
            :value="profile?.[key]"
            :placeholder="defaults[key] ? 'Default · ' + defaults[key] : 'Unknown'"
            @change="changeGrowth(key, $event.target as HTMLInputElement)"
          />
        </label>
        <RestoreDefault
          v-if="profile?.[key] !== undefined"
          :field="key === 'spreadM' ? 'mature width' : 'years to maturity'"
          class="justify-self-start"
          @click="update({ [key]: undefined })"
        />
      </div>
    </div>
  </fieldset>
</template>
