<script lang="ts">
	// Shrink the step h: differences of samples approach the derivative, and
	// running sums of derivative samples approach the integral.
	//   top:    x(t) with samples x_i = x(i h), and the running sum h·Σ b(t_j) (A⁻¹ b)
	//   bottom: b(t) = dx/dt with the difference quotients of x (A x / h)
	type Scheme = 'backward' | 'forward' | 'centered';

	const FUNCS = [
		{ name: 't²', f: (t: number) => t * t, df: (t: number) => 2 * t, T: 3 },
		{ name: 't³', f: (t: number) => t ** 3, df: (t: number) => 3 * t * t, T: 2 },
		{ name: 'sin t', f: Math.sin, df: Math.cos, T: 6 }
	];
	const STEPS = [1, 0.5, 0.25, 0.1, 0.05];
	const SCHEMES: { id: Scheme; label: string; note: string }[] = [
		{ id: 'backward', label: 'Backward', note: 'x(t) − x(t−h)' },
		{ id: 'forward', label: 'Forward', note: 'x(t+h) − x(t)' },
		{ id: 'centered', label: 'Centered', note: 'x(t+h) − x(t−h), over 2h' }
	];

	let fi = $state(0);
	let si = $state(0); // index into STEPS
	let scheme = $state<Scheme>('backward');

	let fn = $derived(FUNCS[fi]);
	let h = $derived(STEPS[si]);
	let n = $derived(Math.round(fn.T / h));

	function quotient(f: (t: number) => number, t: number, h: number, s: Scheme) {
		if (s === 'backward') return (f(t) - f(t - h)) / h;
		if (s === 'forward') return (f(t + h) - f(t)) / h;
		return (f(t + h) - f(t - h)) / (2 * h);
	}

	// sampled data at the chosen step: i = 0..n
	let ts = $derived(Array.from({ length: n + 1 }, (_, i) => i * h));
	let xs = $derived(ts.map(fn.f));
	let bs = $derived(ts.map(fn.df)); // exact b(t_i), fed to the sum matrix
	let diffs = $derived(ts.map((t, i) => (i === 0 ? 0 : quotient(fn.f, t, h, scheme)))); // (Ax)_i / h
	let sums = $derived.by(() => {
		const out = [0];
		for (let i = 1; i <= n; i++) out.push(out[i - 1] + h * bs[i]); // h · (A⁻¹ b)_i
		return out;
	});

	const maxErr = (a: number[], b: number[]) => Math.max(...a.map((v, i) => (i === 0 ? 0 : Math.abs(v - b[i]))));
	let errDiff = $derived(maxErr(diffs, bs));
	let errSum = $derived(maxErr(sums, xs));

	// stable vertical ranges per function (include the coarsest-step data)
	function range(values: number[]) {
		const lo = Math.min(...values);
		const hi = Math.max(...values);
		const pad = (hi - lo) * 0.1 || 1;
		return [lo - pad, hi + pad] as const;
	}
	function coarse(f: (typeof FUNCS)[number]) {
		const m = Math.round(f.T / STEPS[0]);
		const t = Array.from({ length: m + 1 }, (_, i) => i * STEPS[0]);
		const curve = Array.from({ length: 201 }, (_, i) => (i / 200) * f.T);
		const bExtra = SCHEMES.flatMap((s) => t.slice(1).map((v) => quotient(f.f, v, STEPS[0], s.id)));
		let acc = 0;
		const sExtra = t.map((v, i) => (i === 0 ? 0 : (acc += STEPS[0] * f.df(v))));
		return {
			x: range([...curve.map(f.f), ...sExtra]),
			b: range([...curve.map(f.df), ...bExtra])
		};
	}
	let ranges = $derived(coarse(fn));

	const W = 480;
	const H = 190;
	const PAD = { l: 38, r: 12, t: 10, b: 24 };
	const px = (t: number) => PAD.l + (t / fn.T) * (W - PAD.l - PAD.r);
	const py = (v: number, r: readonly [number, number]) =>
		PAD.t + ((r[1] - v) / (r[1] - r[0])) * (H - PAD.t - PAD.b);

	const curveTs = Array.from({ length: 241 }, (_, i) => i / 240);
	const path = (f: (t: number) => number, r: readonly [number, number]) =>
		curveTs.map((u, i) => `${i ? 'L' : 'M'}${px(u * fn.T).toFixed(1)},${py(f(u * fn.T), r).toFixed(1)}`).join('');

	function niceTicks(r: readonly [number, number]) {
		const span = r[1] - r[0];
		const raw = span / 4;
		const mag = 10 ** Math.floor(Math.log10(raw));
		const step = ([1, 2, 5, 10].find((m) => m * mag >= raw) ?? 10) * mag;
		const out: number[] = [];
		for (let v = Math.ceil(r[0] / step) * step; v <= r[1] + 1e-9; v += step) out.push(Math.round(v / step) * step);
		return out;
	}
	let xTicks = $derived(niceTicks(ranges.x));
	let bTicks = $derived(niceTicks(ranges.b));
	let tTicks = $derived(Array.from({ length: Math.floor(fn.T) + 1 }, (_, i) => i));
	const rd = (v: number) => Math.round(v * 1000) / 1000;
	let dot = $derived(n > 30 ? 2 : n > 12 ? 3 : 4.5);
</script>

<div class="sld not-prose">
	<div class="controls">
		<label>
			Function x(t)
			<select bind:value={fi}>
				{#each FUNCS as f, i (f.name)}
					<option value={i}>{f.name}</option>
				{/each}
			</select>
		</label>
		<label>
			Step h = {h} (n = {n} steps)
			<input type="range" min="0" max={STEPS.length - 1} step="1" bind:value={si} />
		</label>
		<label>
			Difference
			<select bind:value={scheme}>
				{#each SCHEMES as s (s.id)}
					<option value={s.id}>{s.label}: {s.note}</option>
				{/each}
			</select>
		</label>
	</div>

	<figure>
		<figcaption>
			<span class="key blue"></span> x(t) and samples xᵢ &nbsp; <span class="key orange"></span> running sum of b: h·A⁻¹b
		</figcaption>
		<svg viewBox="0 0 {W} {H}" role="img" aria-label="x(t), its samples and the running sum of its derivative">
			{#each xTicks as v (v)}
				<line class="grid" x1={PAD.l} x2={W - PAD.r} y1={py(v, ranges.x)} y2={py(v, ranges.x)} />
				<text class="tick" x={PAD.l - 5} y={py(v, ranges.x) + 4} text-anchor="end">{rd(v)}</text>
			{/each}
			{#each tTicks as t (t)}
				<text class="tick" x={px(t)} y={H - 7} text-anchor="middle">{t}</text>
			{/each}
			<path class="curve" d={path(fn.f, ranges.x)} />
			{#each ts as t, i (i)}
				<circle class="sample" cx={px(t)} cy={py(xs[i], ranges.x)} r={dot} />
				{#if i > 0}
					<circle class="est" cx={px(t)} cy={py(sums[i], ranges.x)} r={dot} />
				{/if}
			{/each}
		</svg>
	</figure>

	<figure>
		<figcaption>
			<span class="key blue"></span> b(t) = dx/dt &nbsp; <span class="key orange"></span> differences: (Ax)ᵢ / h
		</figcaption>
		<svg viewBox="0 0 {W} {H}" role="img" aria-label="The derivative and the difference quotients of x">
			{#each bTicks as v (v)}
				<line class="grid" x1={PAD.l} x2={W - PAD.r} y1={py(v, ranges.b)} y2={py(v, ranges.b)} />
				<text class="tick" x={PAD.l - 5} y={py(v, ranges.b) + 4} text-anchor="end">{rd(v)}</text>
			{/each}
			{#each tTicks as t (t)}
				<text class="tick" x={px(t)} y={H - 7} text-anchor="middle">{t}</text>
			{/each}
			<path class="curve" d={path(fn.df, ranges.b)} />
			{#each ts as t, i (i)}
				{#if i > 0}
					<circle class="est" cx={px(t)} cy={py(diffs[i], ranges.b)} r={dot} />
				{/if}
			{/each}
		</svg>
	</figure>

	<p class="readout">
		Largest error of the differences: <b>{errDiff.toFixed(3)}</b> &nbsp;·&nbsp; of the running sum:
		<b>{errSum.toFixed(3)}</b>
	</p>

	{#if n <= 6}
		<table>
			<thead>
				<tr><th>tᵢ</th><th>xᵢ = x(tᵢ)</th><th>(Ax)ᵢ / h</th><th>exact dx/dt</th></tr>
			</thead>
			<tbody>
				{#each ts as t, i (i)}
					{#if i > 0}
						<tr>
							<td>{rd(t)}</td><td>{rd(xs[i])}</td><td>{rd(diffs[i])}</td><td>{rd(bs[i])}</td>
						</tr>
					{/if}
				{/each}
			</tbody>
		</table>
	{/if}
</div>

<style>
	.sld {
		margin: 1.5rem 0;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
	}
	.controls label {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		font-size: 0.9rem;
	}
	.controls select {
		padding: 0.25rem;
		background: var(--color-base-100);
		border: 1px solid color-mix(in oklab, var(--color-base-content) 30%, transparent);
		border-radius: 4px;
	}
	figure {
		margin: 0;
	}
	figcaption {
		font-size: 0.85rem;
		margin-bottom: 0.25rem;
	}
	.key {
		display: inline-block;
		width: 0.7rem;
		height: 0.7rem;
		border-radius: 50%;
		vertical-align: middle;
	}
	.key.blue {
		background: var(--color-primary);
	}
	.key.orange {
		background: #e8590c;
	}
	svg {
		width: 100%;
		height: auto;
		background: var(--color-base-100);
		border: 1px solid color-mix(in oklab, var(--color-base-content) 20%, transparent);
		border-radius: 6px;
	}
	.grid {
		stroke: color-mix(in oklab, var(--color-base-content) 15%, transparent);
	}
	.tick {
		font-size: 11px;
		fill: color-mix(in oklab, var(--color-base-content) 75%, transparent);
	}
	.curve {
		fill: none;
		stroke: var(--color-primary);
		stroke-width: 2;
	}
	.sample {
		fill: var(--color-primary);
	}
	.est {
		fill: #e8590c;
		fill-opacity: 0.85;
		stroke: var(--color-base-100);
		stroke-width: 1;
	}
	.readout {
		margin: 0;
		font-size: 0.9rem;
	}
	table {
		border-collapse: collapse;
		font-size: 0.85rem;
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 0.15rem 0.75rem;
		text-align: right;
		border-bottom: 1px solid color-mix(in oklab, var(--color-base-content) 20%, transparent);
	}
</style>
