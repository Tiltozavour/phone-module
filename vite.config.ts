import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
  build: {
    // Выходная папка (корень модуля)
    outDir: '.',
    emptyOutDir: false, // чтобы Vite не удалял module.json и остальные файлы!
    lib: {
      entry: path.resolve(__dirname, 'src/phone.ts'),
      name: 'PhoneModule',
      formats: ['es'],
      fileName: () => 'phone.js' // Имя итогового файла, который указан в module.json
    },
    rollupOptions: {
      // Исключаем внешние глобальные переменные Foundry из билда
      external: [/^foundry/],
    }
  }
});