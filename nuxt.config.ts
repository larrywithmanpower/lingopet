// https://nuxt.com/docs/api/configuration/nuxt-config

// GitHub Pages 部署：站台位於 https://<user>.github.io/lingopet/
// 因此 baseURL 必須是 /lingopet/。
// 本地開發時用 NUXT_APP_BASE_URL=/ 即可（用 npm run dev 預設就是 /）。
const isProd = process.env.NODE_ENV === 'production'
const baseURL = process.env.NUXT_APP_BASE_URL ?? (isProd ? '/lingopet/' : '/')

export default defineNuxtConfig({
  compatibilityDate: '2026-04-25',
  devtools: { enabled: true },

  modules: [
    '@pinia/nuxt',
    '@vite-pwa/nuxt',
  ],

  // 純靜態網站（適合 GitHub Pages）
  ssr: false,

  app: {
    baseURL,
    head: {
      title: 'LingoPet 精靈學單字',
      htmlAttrs: { lang: 'zh-Hant' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: '陪小朋友一起學英文單字的國風精靈養成遊戲' },
        { name: 'theme-color', content: '#F8E8E8' },
      ],
      link: [
        { rel: 'icon', type: 'image/x-icon', href: `${baseURL}favicon.ico` },
        { rel: 'apple-touch-icon', sizes: '180x180', href: `${baseURL}apple-touch-icon-180x180.png` },
        // 手動掛 manifest（vite-pwa 在 ssr: false + generate 模式下不會自動注入）
        { rel: 'manifest', href: `${baseURL}manifest.webmanifest` },
      ],
    },
  },

  css: [
    '~/assets/styles/main.css',
  ],

  // PWA 設定：可以「加到主畫面」當成 App
  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      name: 'LingoPet 精靈學單字',
      short_name: 'LingoPet',
      description: '國風精靈養成 × 英文單字學習',
      theme_color: '#F8E8E8',
      background_color: '#FFFBF5',
      lang: 'zh-Hant',
      display: 'standalone',
      orientation: 'portrait',
      start_url: baseURL,
      scope: baseURL,
      icons: [
        { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
        { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,png,svg,ico,woff2,mp3}'],
    },
    devOptions: {
      enabled: false,
      type: 'module',
    },
  },
})
