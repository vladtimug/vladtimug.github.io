<script>
	import katex from 'katex';

	let { tex, block = false } = $props();

	let html = $derived(
		katex.renderToString(tex, {
			displayMode: block,
			throwOnError: false
		})
	);
</script>

{#if block}
	<div class="my-4 overflow-x-auto">{@html html}</div>
{:else}
	<span>{@html html}</span>
{/if}
