<script lang="ts">
	// Editable Python snippet that runs in the browser (see #lib/pyodide).
	import { untrack } from 'svelte';
	import { runPython } from '#lib/pyodide.ts';

	let { code }: { code: string } = $props();

	let source = $state(untrack(() => code));
	let status = $state<'idle' | 'loading' | 'running'>('idle');
	let ready = $state(false); // true once Python has been downloaded
	let output = $state('');
	let error = $state<string | null>(null);

	async function run() {
		if (status !== 'idle') return;
		status = ready ? 'running' : 'loading';
		error = null;
		try {
			const result = await runPython(source);
			ready = true;
			output = result.output;
			error = result.error;
		} catch {
			output = '';
			error = 'Could not download Python. Check your connection and try again.';
		} finally {
			status = 'idle';
		}
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
			e.preventDefault();
			run();
		}
	}
</script>

<div class="py not-prose">
	<textarea
		bind:value={source}
		{onkeydown}
		rows={source.split('\n').length}
		spellcheck="false"
		autocapitalize="off"
		autocomplete="off"
		aria-label="Python code"
	></textarea>
	<div class="bar">
		<button type="button" class="btn btn-sm btn-primary" onclick={run} disabled={status !== 'idle'}>
			{status === 'loading' ? 'Downloading Python…' : status === 'running' ? 'Running…' : 'Run'}
		</button>
		<button type="button" class="btn btn-sm" onclick={() => (source = code)} disabled={source === code}>
			Reset code
		</button>
		<span class="hint">Ctrl/Cmd + Enter</span>
	</div>
	<pre class="out" class:err={error !== null} aria-live="polite">{output}{error ?? ''}</pre>
</div>

<style>
	.py {
		margin: 1.5rem 0;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	textarea,
	.out {
		font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 0.85rem;
		line-height: 1.5;
		padding: 0.75rem 1rem;
		border-radius: 6px;
		margin: 0;
		overflow-x: auto;
	}
	textarea {
		width: 100%;
		resize: vertical;
		white-space: pre;
		background: var(--color-base-200);
		border: 1px solid color-mix(in oklab, var(--color-base-content) 20%, transparent);
	}
	.bar {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.hint {
		font-size: 0.8rem;
		color: color-mix(in oklab, var(--color-base-content) 60%, transparent);
	}
	.out {
		min-height: 3rem;
		white-space: pre;
		background: var(--color-base-300);
		color: var(--color-base-content);
	}
	.out.err {
		color: var(--color-error);
	}
</style>
