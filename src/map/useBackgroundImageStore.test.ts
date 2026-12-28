import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, expect, expectTypeOf, it } from 'vitest';
import { usePlanCommandHistory } from '@/garden/usePlanCommandHistory';
import { useGardenSessionStore } from '@/session/useGardenSessionStore';
import { useBackgroundImageStore } from './useBackgroundImageStore';

beforeEach(() => setActivePinia(createPinia()));

it('keeps the image and opacity read-only across document replacements', () => {
  const background = useBackgroundImageStore();
  type View = Pick<typeof background, 'dataUrl' | 'opacity'>;
  expectTypeOf<View>().toEqualTypeOf<Readonly<View>>();
  const session = useGardenSessionStore();
  const image = 'data:image/png;base64,image';
  session.hydrateFromDocument({
    ...session.snapshot(),
    backgroundImage: image,
    backgroundOpacity: 0.6,
  });
  expect(background).toMatchObject({ dataUrl: image, opacity: 0.6 });
  background.setImage(undefined);
  expect(background.dataUrl).toBeUndefined();
  usePlanCommandHistory().undo();
  expect(background.dataUrl).toBe(image);
});

it('undoes all opacity changes in a single slider gesture together', () => {
  const background = useBackgroundImageStore();
  const initial = background.opacity;
  const gesture = Symbol('slider');
  background.setOpacity(0.6, gesture);
  background.setOpacity(0.8, gesture);
  expect(background.opacity).toBe(0.8);
  usePlanCommandHistory().undo();
  expect(background.opacity).toBe(initial);
});
