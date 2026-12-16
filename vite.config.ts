import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const base = env.VITE_BASE_PATH?.trim() || '/recipe-store/';
  if (!/^\/(?:[A-Za-z0-9._-]+\/)*$/.test(base)) {
    throw new Error('VITE_BASE_PATH は /recipe-store/ または / の形式で指定してください。');
  }

  return {
    base,
    plugins: [
      VitePWA({
        registerType: 'prompt',
        includeAssets: ['icons/*.png', 'icons/favicon.svg'],
        manifest: {
          id: base,
          name: 'レシピ',
          short_name: 'レシピ',
          description: 'レシピ管理アプリ',
          lang: 'ja',
          start_url: base,
          scope: base,
          display: 'standalone',
          theme_color: '#315747',
          background_color: '#faf9f6',
          icons: [
            { src: `${base}icons/icon-192.png`, sizes: '192x192', type: 'image/png' },
            { src: `${base}icons/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html}'],
          navigateFallback: 'index.html',
          cleanupOutdatedCaches: true,
          // Firebase の認証・DB通信はキャッシュしない。
          runtimeCaching: [],
        },
      }),
    ],
  };
});
