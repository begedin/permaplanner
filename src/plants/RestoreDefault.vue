<script setup lang="ts">
  defineProps<{ field: string }>();
</script>

<template>
  <button
    type="button"
    class="link-soft text-xs text-sage-800 underline underline-offset-2 py-1"
    :aria-label="`Restore default ${field}`"
  >
    Restore default
  </button>
</template>
