import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import fs from 'node:fs'

// 404.html, example.json e img/ ficam soltos na raiz de resources/ (junto com
// os .html de entrada), não numa pasta public/ — então o mecanismo padrão de
// "publicDir" do Vite não os copia sozinho. Esse plugin copia esses caminhos
// específicos pra dentro do outDir a cada build (inclusive em --watch).
function copyStaticAssets(root, outDir, items) {
    return {
        name: 'copy-static-assets',
        closeBundle() {
            const resolvedRoot = path.resolve(__dirname, root)
            const resolvedOutDir = path.resolve(resolvedRoot, outDir)
            for (const item of items) {
                fs.cpSync(
                    path.join(resolvedRoot, item),
                    path.join(resolvedOutDir, item),
                    { recursive: true }
                )
            }
        }
    }
}

// Dentro do Docker o HMR alcança o Nginx pela edge-network; fora dele, pela porta publicada
const apiTarget = (process.env.IS_DOCKER == "true") ? 'http://nginx-container:80' : 'http://localhost:8080'

export default defineConfig({
    root: 'resources',
    plugins: [
        react(),
        copyStaticAssets('resources', '../public', ['404.html', 'example.json', 'img'])
    ],
    server: {
        open: (process.env.IS_DOCKER !== "true"),
        hmr: true,
        host: true,
        port: (process.env.IS_DOCKER == "true") ? 5172 : 5173,
        // No HMR, /api e /socket.io vão para o Nginx (que repassa ao nodeweb e ao websocket),
        // assim o front usa os mesmos caminhos relativos do build oficial.
        proxy: {
            '/api': { target: apiTarget, changeOrigin: false },
            '/socket.io': { target: apiTarget, ws: true, changeOrigin: false },
        },
    },
    resolve: {
        alias: {
            '@fa': path.resolve(__dirname, 'node_modules/@fortawesome/fontawesome-free')
        },
    },
    build: {
        outDir: '../public',
        emptyOutDir: true,
        manifest: true,
        rollupOptions: {
            input: [
                // Uma entrada por view: cada .html carrega o seu js/pages/<view>.tsx
                "./resources/index.html",
                "./resources/login.html",
                "./resources/users.html",
                "./resources/profile.html",
                "./resources/picture.html",
                "./resources/addresses.html",
                "./resources/courses.html",
                "./resources/enrollment.html",
                "./resources/search.html",
                "./resources/chat.html",
                // Entradas avulsas, ainda usadas pelas Views EJS do curso via helper vite()
                "./resources/css/app.css",
                "./resources/js/app.ts"
            ],
            output: {
                assetFileNames: 'src/[name].[hash][extname]',
                entryFileNames: 'src/[name].[hash].js',
                chunkFileNames: 'src/[name].[hash].js',
            }
        }
    }
})
