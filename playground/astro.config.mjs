import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://tonyblu331.github.io',
  base: '/motion-cues',
  integrations: [
    react(),
    starlight({
      title: 'Motion Cues',
      logo: { src: '/src/assets/logo.svg' },
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/tonyblu331/motion-cues' }],
      customCss: ['./src/assets/app.css'],
      components: {
        MarkdownContent: './src/components/overrides/MarkdownContent.astro',
      },
      sidebar: [
        { label: 'Getting Started', slug: 'getting-started' },
        {
          label: 'API',
          items: [
            { slug: 'api/defineCue' },
            { slug: 'api/observeCue' },
            { slug: 'api/cueBus' },
            { slug: 'api/useCueState' },
          ],
        },
      ],
    }),
  ],
});
