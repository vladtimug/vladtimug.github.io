<script lang="ts">
	import './layout.css';
	import 'katex/dist/katex.min.css';
	import favicon from '#lib/assets/favicon.svg';
	import { series } from '#lib/content.ts';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const current = $derived(page.url.pathname.replace(/\/$/, '') || '/');

	// wide screens: the sidebar can be hidden and shown again
	let sidebar = $state(true);

	// narrow screens: the dropdown version of the index closes after each navigation
	let open = $state(false);
	$effect(() => {
		void current;
		open = false;
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{#snippet index()}
	<nav aria-label="Index">
		<ul class="menu w-full gap-1 p-0">
			{#each series as s (s.href)}
				<li>
					<a
						href={s.href}
						class="block font-semibold whitespace-normal"
						class:menu-active={current === s.href}
						aria-current={current === s.href ? 'page' : undefined}
					>
						{s.title}
					</a>
					<ul>
						{#each s.posts as p (p.href)}
							<li>
								<a
									href={p.href}
									class="block whitespace-normal"
									class:menu-active={current === p.href}
									aria-current={current === p.href ? 'page' : undefined}
								>
									{p.title}
								</a>
							</li>
						{/each}
					</ul>
				</li>
			{/each}
		</ul>
	</nav>
{/snippet}

<div class="flex min-h-dvh flex-col bg-base-200 text-base-content">
	<div class="navbar mx-auto max-w-5xl bg-base-100 px-4 shadow-sm">
		<div class="flex-1">
			<a href="/" class="font-serif text-lg font-semibold">Engineering &amp; Math Notes</a>
		</div>
	</div>

	<div class="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-10 sm:py-14 md:flex-row">
		<details class="rounded-box bg-base-100 shadow-sm md:hidden" bind:open>
			<summary class="cursor-pointer px-4 py-3 font-medium">Index</summary>
			<div class="px-2 pb-3">{@render index()}</div>
		</details>

		<aside class="hidden shrink-0 md:block" class:w-56={sidebar}>
			<div class="sticky top-6 rounded-box bg-base-100 shadow-sm">
				<button
					type="button"
					class="btn btn-ghost btn-sm m-1 gap-2"
					aria-expanded={sidebar}
					aria-controls="site-index"
					onclick={() => (sidebar = !sidebar)}
				>
					<svg
						viewBox="0 0 24 24"
						class="size-4 transition-transform"
						class:rotate-90={sidebar}
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						<path d="M9 6l6 6-6 6" />
					</svg>
					Index
				</button>
				{#if sidebar}
					<div id="site-index" class="p-2 pt-0">{@render index()}</div>
				{/if}
			</div>
		</aside>

		<main class="min-w-0 flex-1">
			<article class="prose max-w-[70ch] bg-base-100 p-6 sm:p-10 rounded-box shadow-sm">
				{@render children()}
			</article>
		</main>
	</div>
</div>
