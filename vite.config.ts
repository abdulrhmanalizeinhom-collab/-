import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        registerType: 'autoUpdate',
        includeAssets: ['apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png', 'pwa-badge.png', 'icon.svg'],
        manifest: {
          id: '/',
          name: 'الحمدلله — رفيق المسلم اليومي',
          short_name: 'الحمدلله',
          description:
            'تطبيق إسلامي شامل لمواقيت الصلاة، القرآن الكريم، الأذكار، المسبحة الإلكترونية، واتجاه القبلة.',
          theme_color: '#05332A',
          background_color: '#042C24',
          display: 'standalone',
          dir: 'rtl',
          lang: 'ar',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          shortcuts: [
            {
              name: 'القرآن الكريم',
              short_name: 'القرآن',
              description: 'فتح المصحف والتلاوة الصوتية فوراً',
              url: '/?tab=quran',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'مواقيت الصلاة والأذان',
              short_name: 'المواقيت',
              description: 'عرض مواعيد الصلاة وأصوات المؤذنين',
              url: '/?tab=prayers',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'الأذكار اليومية',
              short_name: 'الأذكار',
              description: 'أذكار الصباح والمساء والأدعية المأثورة',
              url: '/?tab=adhkar',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'العالم الإسلامي الذكي',
              short_name: 'العالم الذكي',
              description: 'اسأل العالم الشرعي الذكي في كل أمور الدين',
              url: '/?tab=ai_scholar',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'المسبحة الإلكترونية',
              short_name: 'المسبحة',
              description: 'تسبيح وأذكار مباشرة بدون إنترنت',
              url: '/?tab=tasbih',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'بحث سريع بدون نت',
              short_name: 'البحث',
              description: 'ابحث في السور والأذكار والقصص والأصوات',
              url: '/?action=search',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
          ],
        },
        injectManifest: {
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,json}'],
          globIgnores: [
            '**/assets/story_*',
            '**/assets/aistudio/**',
            '**/assets/quranFull-*.js',
          ],
        },
        devOptions: {
          enabled: process.env.DISABLE_HMR !== 'true',
          type: 'module',
        },
      }),
    ],
    build: {
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('firebase')) return 'vendor-firebase';
            if (id.includes('motion') || id.includes('framer-motion')) return 'vendor-motion';
            if (id.includes('lucide-react')) return 'vendor-icons';
            if (id.includes('react-dom') || id.includes('/react/')) return 'vendor-react';
            return undefined;
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
