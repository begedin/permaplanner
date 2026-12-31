import { mkdirSync, mkdtempDisposableSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { build } from 'vite';
import { expect, it } from 'vitest';

it.each(['public/icons/sprout.png', 'src/session/tip-jar-seedling.webp'])(
  'rejects %s when it is still a Git LFS pointer',
  async (image) => {
    using root = mkdtempDisposableSync(join(tmpdir(), 'permaplanner-images-'));
    const path = join(root.path, image);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(
      path,
      `version https://git-lfs.github.com/spec/v1\noid sha256:${'1'.repeat(64)}\nsize 192\n`,
    );

    await expect(
      build({
        root: root.path,
        configFile: 'vite.config.ts',
        build: { write: false },
      }),
    ).rejects.toThrow(`${path} is a Git LFS pointer. Run "git lfs pull"`);
  },
);
