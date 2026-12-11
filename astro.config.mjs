import { defineConfig } from 'astro/config';

// Site estático: o HTML sai pronto e o JavaScript só entra onde houver movimento.
export default defineConfig({
  output: 'static',
  site: 'https://moodpost.com.br',
});
