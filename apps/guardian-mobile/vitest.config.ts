import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const appModule = (name: string) => fileURLToPath(new URL(`./node_modules/${name}`, import.meta.url));

export default defineConfig({
  resolve: { alias: {
    '@veto/sdk': fileURLToPath(new URL('../../sdk/src/index.ts', import.meta.url)),
    '@solana/web3.js': appModule('@solana/web3.js'),
    '@solana/spl-token': appModule('@solana/spl-token'),
    '@anchor-lang/core': appModule('@anchor-lang/core'),
    'bn.js': appModule('bn.js'),
  } },
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
});
