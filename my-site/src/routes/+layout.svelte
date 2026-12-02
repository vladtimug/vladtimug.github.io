<script lang="ts">
	import './layout.css';
	import 'katex/dist/katex.min.css';
	import favicon from '#lib/assets/favicon.svg';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const nav = [
		{ href: '/', label: 'Home' },
		{ href: '/courses/mit-1806', label: 'MIT 18.06' }
	];

	const isActive = (href: string) =>
		href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href);
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="flex min-h-dvh flex-col bg-base-200 text-base-content">
	<div class="navbar mx-auto max-w-4xl flex-wrap bg-base-100 px-4 shadow-sm">
		<div class="flex-1">
			<a href="/" class="font-serif text-lg font-semibold">Engineering &amp; Math Notes</a>
		</div>
		<nav aria-label="Main">
			<ul class="menu menu-horizontal px-1">
				{#each nav as item (item.href)}
					<li>
						<a href={item.href} class:active={isActive(item.href)} aria-current={isActive(item.href) ? 'page' : undefined}>
							{item.label}
						</a>
					</li>
				{/each}
			</ul>
		</nav>
	</div>

	<main class="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:py-14">
		<article class="prose max-w-[70ch] bg-base-100 p-6 sm:p-10 rounded-box shadow-sm">
			{@render children()}
		</article>
	</main>

	<footer class="footer footer-center mx-auto max-w-4xl p-6 text-base-content/70">
		<p>Notes on coding projects and public university coursework.</p>
	</footer>
</div>
