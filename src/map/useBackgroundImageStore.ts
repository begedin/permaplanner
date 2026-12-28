import { defineStore } from 'pinia';
import { computed } from 'vue';
import { usePlanCommandHistory } from '@/garden/usePlanCommandHistory';
import { usePlanStateStore } from '@/garden/usePlanStateStore';

export const useBackgroundImageStore = defineStore('backgroundImage', () => {
  const plan = usePlanStateStore();
  const history = usePlanCommandHistory();

  const setImage = (dataUrl: string | undefined) => {
    history.runMutation(() => {
      plan.state.backgroundImageDataUrl = dataUrl;
    });
  };

  const setOpacity = (opacity: number, token?: symbol) => {
    history.runMutation(() => {
      plan.state.backgroundOpacity = opacity;
    }, token);
  };

  return {
    dataUrl: computed(() => plan.state.backgroundImageDataUrl),
    opacity: computed(() => plan.state.backgroundOpacity),
    setImage,
    setOpacity,
  };
});
