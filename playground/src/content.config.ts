import { defineCollection } from 'astro:content';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

export const collections = {
	docs: defineCollection({
		loader: docsLoader({
			generateId: ({ entry, base }) => {
				const id = entry.replace(base, '').replace(/\.\w+$/, '').replace(/\\/g, '/');
				return id.startsWith('/') ? id.slice(1) : id;
			},
		}),
		schema: docsSchema(),
	}),
};
