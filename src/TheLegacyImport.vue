<script setup lang="ts">
  import { ref } from 'vue';
  import { useRouter } from 'vue-router';

  import { importLocalFile } from './legacyImport/localFile';
  import { routeNames } from './router';
  import { useGardenSessionStore } from './stores/useGardenSessionStore';

  const router = useRouter();
  const gardenSession = useGardenSessionStore();

  const actionError = ref<string | undefined>();
  const fileInput = ref<HTMLInputElement>();

  const importSelectedFile = async (event: Event) => {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const garden = await importLocalFile(file);
      gardenSession.activateGardenRecord(garden);
      await router.replace({ name: routeNames.guilds });
    } catch (e) {
      actionError.value = e instanceof Error ? e.message : String(e);
    }
  };

  const startEmpty = async () => {
    actionError.value = undefined;
    try {
      await gardenSession.createEmptyGarden('My garden');
      await router.replace({ name: routeNames.guilds });
    } catch (e) {
      actionError.value = e instanceof Error ? e.message : String(e);
    }
  };
</script>

<template>
  <div class="min-h-full flex items-center justify-center p-6 bg-parchment-100">
    <div
      class="w-full max-w-lg rounded-2xl border border-parchment-300/55 paper-surface shadow-parchment-lg p-8"
    >
      <header class="text-center mb-6">
        <h1 class="text-xl font-semibold text-ink-800">Set up your garden</h1>
        <p class="mt-2 text-ink-600">
          Import an existing plan or start with an empty garden.
        </p>
      </header>

      <section class="space-y-3">
        <input
          ref="fileInput"
          type="file"
          accept=".json,application/json"
          hidden
          @click="actionError = undefined"
          @change="importSelectedFile"
        />
        <button
          type="button"
          class="w-full btn-soft-primary px-4 py-3 font-medium text-left"
          @click="fileInput?.click()"
        >
          Import JSON file…
        </button>
        <button
          type="button"
          class="w-full btn-soft-secondary px-4 py-3 font-medium text-left"
          @click="startEmpty"
        >
          Create empty garden
        </button>
      </section>

      <p
        v-if="actionError"
        class="mt-4 text-sm text-red-700"
        role="alert"
      >
        {{ actionError }}
      </p>
    </div>
  </div>
</template>
