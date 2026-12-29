<script setup lang="ts" generic="T extends string">
  defineProps<{ title: string; options: Record<string, T> }>();
  const selected = defineModel<T[]>('value', { required: true });
</script>

<template>
  <div>
    <div class="flex items-center justify-between">
      <h3 class="text-ink-800">{{ title }}</h3>
      <slot />
    </div>
    <div class="gap-2 grid grid-cols-2">
      <label
        v-for="option in options"
        :key="option"
        class="inline-flex items-center cursor-pointer"
      >
        <input
          v-model="selected"
          type="checkbox"
          :value="option"
          class="sr-only peer"
        />
        <div
          class="relative w-11 h-6 bg-parchment-300 peer-focus:outline-hidden peer-focus:ring-4 peer-focus:ring-sage-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:rtl:after:-translate-x-full peer-checked:after:border-parchment-50 after:content-[''] after:absolute after:top-[2px] after:inset-s-[2px] after:bg-parchment-50 after:border-parchment-400 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sage-500"
        ></div>
        <span class="ms-3 text-sm font-medium text-ink-800">{{
          option.replace('_', ' ').replace(/\b\w/g, (char) => char.toUpperCase())
        }}</span>
      </label>
    </div>
  </div>
</template>
