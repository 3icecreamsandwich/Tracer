const generatedDirectories = /(?:^|[\\/])(?:\.tracer-release[.-][^\\/]+|\.(?:nuxt|output)(?:-[^\\/]+)?|\.build)(?:[\\/]|$)/

export default defineNuxtConfig({
  ssr: false,
  buildDir: process.env.TRACER_BUILD_DIR || '.build/nuxt/app',
  app: {
    // app.tracerquiz.com uses '/'; set NUXT_APP_BASE_URL for a subdirectory.
    baseURL: process.env.NUXT_APP_BASE_URL || '/',
    head: {
      meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' }],
      // Keep this in the initial document head. Browsers often do not refresh a
      // favicon that is added only after the client-side app hydrates.
      link: [{ rel: 'icon', type: 'image/png', sizes: '32x32', href: '/tracer-favicon.png' }],
    }
  },
  runtimeConfig: {
    aiGatewayUrl: process.env.VITE_TRACER_AI_GATEWAY_URL || 'https://app.tracerquiz.com',
    githubOauthClientId: process.env.VITE_GITHUB_OAUTH_CLIENT_ID || '',
    supabaseUrl: process.env.VITE_SUPABASE_URL || '',
    supabasePublishableKey: process.env.VITE_SUPABASE_PUBLISHABLE_KEY || '',
    // Optional, administrator-controlled HTTPS origin for OpenAI-compatible APIs.
    webAiCompatibleOrigin: process.env.NUXT_WEB_AI_COMPATIBLE_ORIGIN || '',
  },
  nitro: {
    compressPublicAssets: true,
    ...(process.env.TRACER_CLOUDFLARE === '1' ? { preset: 'cloudflare-module', output: { dir: '.output-cloudflare' }, cloudflare: { deployConfig: false } } : {}),
  },
  compatibilityDate: '2026-07-10',
  ignore: ['src-tauri/**', '/.tracer-release[.-]*', '/.build', '/.nuxt-*', '/.output-*'],

  modules: ['@nuxt/ui'],
  components: [{ path: '~/components', pathPrefix: false }],
  ui: { colorMode: false, fonts: false },
  css: ['~/assets/css/tailwind.css', 'katex/dist/katex.min.css'],

  experimental: {
    // Reuse Vite's watcher so generated directories are skipped before traversal.
    watcher: 'builder',
    defaults: {
      // Warm the destination on intent, rather than loading every visible link.
      nuxtLink: { prefetchOn: { visibility: false, interaction: true } }
    }
  },

  devServer: {
    host: '127.0.0.1',
    port: 3000
  },

  vite: {
    // Keep concurrent dev and test servers from replacing each other's optimized dependencies.
    cacheDir: `${process.env.TRACER_BUILD_DIR || '.build/nuxt/app'}/vite-cache`,
    clearScreen: false,
    define: { 'import.meta.env.VITE_TRACER_BASE_PATH': JSON.stringify(process.env.NUXT_APP_BASE_URL || '/') },
    resolve: {
      // Slot helpers and the renderer must share Vue's component-instance state.
      dedupe: ['vue', '@vue/runtime-core', '@vue/runtime-dom', '@vue/reactivity', '@vue/shared']
    },
    envPrefix: ['VITE_', 'TAURI_'],
    server: {
      strictPort: true,
      watch: {
        ignored: ['**/src-tauri/**', generatedDirectories]
      }
    },
    optimizeDeps: {
      include: [
        '@ai-sdk/anthropic',
        '@ai-sdk/google',
        '@ai-sdk/openai',
        '@ai-sdk/openai-compatible',
        '@supabase/supabase-js',
        '@tauri-apps/api/event',
        '@tauri-apps/plugin-http',
        'ai',
        'ollama-ai-provider-v2',
        'pdfjs-dist',
        'tesseract.js', // CJS
      ]
    }
  },

  watch: {
    ignore: ['**/src-tauri/**']
  },

  devtools: {
    enabled: false
  }
})
