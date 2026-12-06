<script lang="ts">
	// Discrete walk: positions x (top) and steps b (bottom), linked by
	//   A x = b   (differences)      A⁻¹ b = x   (running sums)
	// b is the single source of truth; x is its running sum, so both
	// directions of the link are always visible and always consistent.
	import MathTex from '#lib/components/Math.svelte';

	const N = 6; // number of steps
	const LIM = 3; // each step b_k lies in [-LIM, LIM]
	const XM = N * LIM; // so every position lies in [-XM, XM]
	const INITIAL = [3, 2, -1, 2, 1, -2];
	const HL = '#e8590c'; // highlight colour for entries that just changed

	let b = $state([...INITIAL]);
	let changedB = $state<number[]>([]); // 0-based indices into b
	let changedX = $state<number[]>([]); // indices into x (1..N)

	// x[0] = 0 is the pinned starting point; x[k] = b[0] + ... + b[k-1]
	let x = $derived.by(() => {
		const out = [0];
		for (const step of b) out.push(out[out.length - 1] + step);
		return out;
	});

	const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

	function commit(next: number[]) {
		const oldX = x;
		const oldB = b;
		b = next;
		const newX = [0];
		for (const step of next) newX.push(newX[newX.length - 1] + step);
		changedB = next.flatMap((v, k) => (v !== oldB[k] ? [k] : []));
		changedX = newX.flatMap((v, i) => (i > 0 && v !== oldX[i] ? [i] : []));
	}

	// Drag step k (0-based): every later position shifts by the same amount.
	function setStep(k: number, v: number) {
		v = clamp(Math.round(v), -LIM, LIM);
		let lo = -Infinity;
		let hi = Infinity;
		for (let j = k + 1; j <= N; j++) {
			lo = Math.max(lo, -XM - x[j]);
			hi = Math.min(hi, XM - x[j]);
		}
		const d = clamp(v - b[k], lo, hi);
		if (d === 0) return;
		const next = [...b];
		next[k] = b[k] + d;
		commit(next);
	}

	// Drag position i (1..N): only the two steps on either side of it change.
	function setPos(i: number, v: number) {
		let lo = Math.max(-XM, x[i - 1] - LIM);
		let hi = Math.min(XM, x[i - 1] + LIM);
		if (i < N) {
			lo = Math.max(lo, x[i + 1] - LIM);
			hi = Math.min(hi, x[i + 1] + LIM);
		}
		v = clamp(Math.round(v), lo, hi);
		if (v === x[i]) return;
		const next = [...b];
		next[i - 1] = v - x[i - 1];
		if (i < N) next[i] = x[i + 1] - v;
		commit(next);
	}

	function reset() {
		b = [...INITIAL];
		changedB = [];
		changedX = [];
	}

	// ---- chart geometry (both charts share the same horizontal axis) ----
	const W = 320;
	const H = 230;
	const PAD = { l: 34, r: 10, t: 12, b: 24 };
	const px = (i: number) => PAD.l + ((i + 0.5) / (N + 1)) * (W - PAD.l - PAD.r);
	const colW = (W - PAD.l - PAD.r) / (N + 1);
	const yFor = (lim: number) => (v: number) =>
		PAD.t + ((lim - v) / (2 * lim)) * (H - PAD.t - PAD.b);
	const toXY = yFor(XM);
	const toBY = yFor(LIM);
	const xTicks = [-XM, -XM / 2, 0, XM / 2, XM];
	const bTicks = [-LIM, 0, LIM];

	let drag: { kind: 'x' | 'b'; idx: number; svg: SVGSVGElement } | null = null;

	function valueAt(e: PointerEvent, svg: SVGSVGElement, lim: number) {
		const r = svg.getBoundingClientRect();
		const y = ((e.clientY - r.top) / r.height) * H;
		return lim - ((y - PAD.t) / (H - PAD.t - PAD.b)) * 2 * lim;
	}

	function apply(kind: 'x' | 'b', idx: number, v: number) {
		if (kind === 'x') setPos(idx, v);
		else setStep(idx, v);
	}

	function down(e: PointerEvent, kind: 'x' | 'b', idx: number) {
		const svg = (e.currentTarget as SVGElement).ownerSVGElement!;
		(e.currentTarget as SVGElement).setPointerCapture(e.pointerId);
		drag = { kind, idx, svg };
		apply(kind, idx, valueAt(e, svg, kind === 'x' ? XM : LIM));
	}
	function move(e: PointerEvent) {
		if (!drag) return;
		apply(drag.kind, drag.idx, valueAt(e, drag.svg, drag.kind === 'x' ? XM : LIM));
	}
	function up() {
		drag = null;
	}
	function key(e: KeyboardEvent, kind: 'x' | 'b', idx: number) {
		const dir = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -1 : 0;
		if (!dir) return;
		e.preventDefault();
		apply(kind, idx, (kind === 'x' ? x[idx] : b[idx]) + dir);
	}

	// ---- matrices rendered with KaTeX; changed entries are coloured ----
	const mat = (rows: string[][]) =>
		String.raw`\begin{bmatrix}${rows.map((r) => r.join(' & ')).join(String.raw` \\ `)}\end{bmatrix}`;
	const vec = (vals: number[], changed: number[], offset: number) =>
		mat(vals.map((v, k) => [changed.includes(k + offset) ? String.raw`\textcolor{${HL}}{${v}}` : `${v}`]));
	const rows = Array.from({ length: N }, (_, r) => r);
	const A = mat(rows.map((r) => rows.map((c) => (c === r ? '1' : c === r - 1 ? '-1' : '0'))));
	const Ainv = mat(rows.map((r) => rows.map((c) => (c <= r ? '1' : '0'))));

	let texDiff = $derived(
		String.raw`\underbrace{${A}}_{A} \underbrace{${vec(x.slice(1), changedX, 1)}}_{x} = \underbrace{${vec(b, changedB, 0)}}_{b}`
	);
	let texSum = $derived(
		String.raw`\underbrace{${Ainv}}_{A^{-1}} \underbrace{${vec(b, changedB, 0)}}_{b} = \underbrace{${vec(x.slice(1), changedX, 1)}}_{x}`
	);

	const sub = (ks: number[], base: string) => ks.map((k) => `${base}${'₀₁₂₃₄₅₆₇₈₉'[k]}`).join(', ');
	let caption = $derived(
		changedB.length === 0
			? 'Drag a point on the top chart or a bar on the bottom chart.'
			: `Changed positions: ${changedX.length ? sub(changedX, 'x') : 'none'}. Changed steps: ${sub(changedB.map((k) => k + 1), 'b')}.`
	);
</script>

<div class="dsd not-prose">
	<div class="charts">
		<figure>
			<figcaption>Position <b>x</b> (drag a point)</figcaption>
			<svg viewBox="0 0 {W} {H}" role="group" aria-label="Positions x" onpointermove={move} onpointerup={up} onpointercancel={up}>
				{#each xTicks as t (t)}
					<line class="grid" class:zero={t === 0} x1={PAD.l} x2={W - PAD.r} y1={toXY(t)} y2={toXY(t)} />
					<text class="tick" x={PAD.l - 5} y={toXY(t) + 4} text-anchor="end">{t}</text>
				{/each}
				<polyline class="path" points={x.map((v, i) => `${px(i)},${toXY(v)}`).join(' ')} />
				{#each x as v, i (i)}
					{#if i === 0}
						<circle class="pt pinned" cx={px(0)} cy={toXY(0)} r="5" />
					{:else}
						<g
							class="col"
							role="slider"
							tabindex="0"
							aria-label="Position x{i}"
							aria-valuemin={-XM}
							aria-valuemax={XM}
							aria-valuenow={v}
							onpointerdown={(e) => down(e, 'x', i)}
							onkeydown={(e) => key(e, 'x', i)}
						>
							<rect class="hit" x={px(i) - colW / 2} y={PAD.t} width={colW} height={H - PAD.t - PAD.b} />
							<circle class="pt" class:hl={changedX.includes(i)} cx={px(i)} cy={toXY(v)} r="6" />
						</g>
					{/if}
					<text class="tick" x={px(i)} y={H - 7} text-anchor="middle">{i === 0 ? 'x₀' : `x${'₀₁₂₃₄₅₆₇₈₉'[i]}`}</text>
				{/each}
			</svg>
		</figure>

		<figure>
			<figcaption>Step <b>b = Ax</b> (drag a bar)</figcaption>
			<svg viewBox="0 0 {W} {H}" role="group" aria-label="Steps b" onpointermove={move} onpointerup={up} onpointercancel={up}>
				{#each bTicks as t (t)}
					<line class="grid" class:zero={t === 0} x1={PAD.l} x2={W - PAD.r} y1={toBY(t)} y2={toBY(t)} />
					<text class="tick" x={PAD.l - 5} y={toBY(t) + 4} text-anchor="end">{t}</text>
				{/each}
				{#each b as v, k (k)}
					<g
						class="col"
						role="slider"
						tabindex="0"
						aria-label="Step b{k + 1}"
						aria-valuemin={-LIM}
						aria-valuemax={LIM}
						aria-valuenow={v}
						onpointerdown={(e) => down(e, 'b', k)}
						onkeydown={(e) => key(e, 'b', k)}
					>
						<rect class="hit" x={px(k + 1) - colW / 2} y={PAD.t} width={colW} height={H - PAD.t - PAD.b} />
						<rect
							class="bar"
							class:hl={changedB.includes(k)}
							x={px(k + 1) - colW * 0.3}
							width={colW * 0.6}
							y={Math.min(toBY(v), toBY(0))}
							height={Math.abs(toBY(v) - toBY(0))}
						/>
					</g>
					<text class="tick" x={px(k + 1)} y={H - 7} text-anchor="middle">b{'₀₁₂₃₄₅₆₇₈₉'[k + 1]}</text>
				{/each}
			</svg>
		</figure>
	</div>

	<p class="caption" aria-live="polite">{caption}</p>

	<div class="eqs">
		<MathTex block tex={texDiff} />
		<MathTex block tex={texSum} />
	</div>

	<button type="button" class="btn btn-sm self-start" onclick={reset}>Reset</button>
</div>

<style>
	.dsd {
		margin: 1.5rem 0;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}
	.charts {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
		gap: 1rem;
	}
	figure {
		margin: 0;
	}
	figcaption {
		font-size: 0.9rem;
		margin-bottom: 0.25rem;
	}
	svg {
		width: 100%;
		height: auto;
		touch-action: none;
		user-select: none;
		background: var(--color-base-100);
		border: 1px solid color-mix(in oklab, var(--color-base-content) 20%, transparent);
		border-radius: 6px;
	}
	.grid {
		stroke: color-mix(in oklab, var(--color-base-content) 15%, transparent);
	}
	.grid.zero {
		stroke: color-mix(in oklab, var(--color-base-content) 55%, transparent);
	}
	.tick {
		font-size: 11px;
		fill: color-mix(in oklab, var(--color-base-content) 75%, transparent);
	}
	.path {
		fill: none;
		stroke: var(--color-primary);
		stroke-width: 2;
	}
	.pt {
		fill: var(--color-primary);
		stroke: var(--color-base-100);
		stroke-width: 2;
	}
	.pt.pinned {
		fill: var(--color-base-100);
		stroke: var(--color-primary);
	}
	.bar {
		fill: var(--color-primary);
	}
	.pt.hl,
	.bar.hl {
		fill: #e8590c;
	}
	.hit {
		fill: transparent;
	}
	.col {
		cursor: ns-resize;
		outline: none;
	}
	.col:focus-visible .hit {
		fill: color-mix(in oklab, var(--color-primary) 15%, transparent);
	}
	.caption {
		margin: 0;
		font-size: 0.9rem;
		min-height: 1.4em;
	}
	.eqs {
		font-size: 0.8rem;
		overflow-x: auto;
	}
</style>
