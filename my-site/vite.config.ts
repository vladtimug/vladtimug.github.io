import { page_data } from '@mdsvex/plugin-page-data';
import { external_links } from '@mdsvex/plugin-external-links';
import { toc } from '@mdsvex/plugin-toc';
import { anchors } from '@mdsvex/plugin-anchors';
import { figures } from '@mdsvex/plugin-figures';
import { code_blocks } from '@mdsvex/plugin-code-blocks';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';
import { mdsvex } from 'mdsvex';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		mdsvex({
			heading_ids: true,
			unwrap_images: true,
			plugins: [
				code_blocks(),
				figures(),
				anchors(),
				toc(),
				external_links(),
				page_data()
			]
		}),
		tailwindcss(),
		mdsvex({ extensions: ['.svx'] }),
		sveltekit({
			extensions: ['.svelte', '.svx'],
			adapter: adapter({
				pages: 'build',
				assets: 'build',
				fallback: '404.html'
			})
		})
	]
});
