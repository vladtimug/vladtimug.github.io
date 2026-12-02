<script lang="ts">
	// Interactive 2D view of y = A x.
	// Matrix A defaults to the pset 1 matrix; edit entries to explore.
	let a11 = $state(1);
	let a12 = $state(2);
	let a21 = $state(0);
	let a22 = $state(1);
	let x1 = $state(1);
	let x2 = $state(1);

	let y1 = $derived(a11 * x1 + a12 * x2);
	let y2 = $derived(a21 * x1 + a22 * x2);

	const SIZE = 300;
	const RANGE = 6;
	const scale = SIZE / (2 * RANGE);
	const toX = (v: number) => SIZE / 2 + v * scale;
	const toY = (v: number) => SIZE / 2 - v * scale;

	const fmt = (v: number) => (Math.round(v * 100) / 100).toString();
</script>

<div class="vt">
	<div class="controls">
		<fieldset>
			<legend>Matrix A</legend>
			<div class="grid">
				<input type="number" step="any" bind:value={a11} aria-label="A row 1 column 1" />
				<input type="number" step="any" bind:value={a12} aria-label="A row 1 column 2" />
				<input type="number" step="any" bind:value={a21} aria-label="A row 2 column 1" />
				<input type="number" step="any" bind:value={a22} aria-label="A row 2 column 2" />
			</div>
		</fieldset>

		<fieldset>
			<legend>Input x</legend>
			<label>
				x₁ = {fmt(x1)}
				<input type="range" min="-5" max="5" step="0.1" bind:value={x1} />
			</label>
			<label>
				x₂ = {fmt(x2)}
				<input type="range" min="-5" max="5" step="0.1" bind:value={x2} />
			</label>
		</fieldset>
	</div>

	<div class="output">
		<p>
			A x = ({fmt(y1)}, {fmt(y2)})
		</p>
	</div>

	<svg viewBox="0 0 {SIZE} {SIZE}" role="img" aria-label="Vector transform plot">
		<!-- grid -->
		{#each Array.from({ length: 2 * RANGE + 1 }, (_, i) => i - RANGE) as g (g)}
			<line class="grid-line" x1={toX(g)} y1={toY(-RANGE)} x2={toX(g)} y2={toY(RANGE)} />
			<line class="grid-line" x1={toX(-RANGE)} y1={toY(g)} x2={toX(RANGE)} y2={toY(g)} />
		{/each}
		<!-- axes -->
		<line class="axis" x1={toX(-RANGE)} y1={toY(0)} x2={toX(RANGE)} y2={toY(0)} />
		<line class="axis" x1={toX(0)} y1={toY(-RANGE)} x2={toX(0)} y2={toY(RANGE)} />
		<!-- input vector x (blue) -->
		<line class="vec-x" x1={toX(0)} y1={toY(0)} x2={toX(x1)} y2={toY(x2)} />
		<!-- output vector A x (orange) -->
		<line class="vec-y" x1={toX(0)} y1={toY(0)} x2={toX(y1)} y2={toY(y2)} />
		<text class="label label-x" x={toX(x1) + 4} y={toY(x2) - 4}>x</text>
		<text class="label label-y" x={toX(y1) + 4} y={toY(y2) - 4}>Ax</text>
	</svg>
</div>

<style>
	.vt {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		margin: 1.5rem 0;
		max-width: 100%;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
	}
	fieldset {
		border: 1px solid #8884;
		border-radius: 6px;
		padding: 0.5rem 0.75rem;
		min-width: 14rem;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(2, 4.5rem);
		gap: 0.4rem;
	}
	input[type='number'] {
		width: 100%;
		padding: 0.25rem;
	}
	label {
		display: block;
		margin: 0.25rem 0;
	}
	label input[type='range'] {
		width: 100%;
	}
	.output p {
		margin: 0;
		font-family: monospace;
	}
	svg {
		width: 100%;
		max-width: 300px;
		height: auto;
		background: #fff;
		border: 1px solid #8884;
		border-radius: 6px;
		color: #222;
	}
	.grid-line {
		stroke: #ddd;
		stroke-width: 1;
	}
	.axis {
		stroke: #888;
		stroke-width: 1.5;
	}
	.vec-x {
		stroke: #1f6feb;
		stroke-width: 2.5;
	}
	.vec-y {
		stroke: #d9480f;
		stroke-width: 2.5;
	}
	.label {
		font-size: 14px;
		font-family: serif;
	}
	.label-x {
		fill: #1f6feb;
	}
	.label-y {
		fill: #d9480f;
	}
</style>
