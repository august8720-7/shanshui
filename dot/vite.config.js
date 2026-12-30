import {defineConfig} from 'vite'
export default defineConfig({
 build:{chunkSizeWarningLimit:1050},
 optimizeDeps:{include:['three','three/addons/utils/BufferGeometryUtils.js','three/addons/loaders/GLTFLoader.js','earcut','fflate','lucide']}
})
