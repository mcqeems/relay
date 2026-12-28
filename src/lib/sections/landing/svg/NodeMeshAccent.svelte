<script lang="ts">
	import { seeded, svgViewportPause, type SvgMotionProps } from '../motion/attach.ts';

	let { loop = true, class: className }: SvgMotionProps = $props();

	const nodes = [
		{ cx: 54, cy: 12, r: 4.5, fill: '#0ea5e9' },
		{ cx: 36, cy: 48, r: 6, fill: '#3b82f6' },
		{ cx: 72, cy: 48, r: 4, fill: '#8b5cf6' },
		{ cx: 50, cy: 82, r: 4.5, fill: '#00c49f' }
	] as const;
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 90 100"
	aria-hidden="true"
	width="80"
	height="96"
	class={['svg-motion overflow-visible', className]}
	{@attach svgViewportPause(loop)}
>
	<g stroke="#38bdf8" stroke-opacity="0.45" stroke-width="1">
		<line x1="18" y1="22" x2="54" y2="12" />
		<line x1="54" y1="12" x2="72" y2="48" />
		<line x1="72" y1="48" x2="50" y2="82" />
		<line x1="50" y1="82" x2="18" y2="66" />
		<line x1="18" y1="66" x2="36" y2="48" />
		<line x1="36" y1="48" x2="54" y2="12" />
		<line x1="36" y1="48" x2="72" y2="48" />
		<line x1="36" y1="48" x2="50" y2="82" />
	</g>
	{#each nodes as node, index (`${node.cx}-${node.cy}`)}
		<circle
			class="accent-node"
			cx={node.cx}
			cy={node.cy}
			r={node.r}
			fill={node.fill}
			style:--n-delay="{(-seeded(index, 7) * 2.5).toFixed(2)}s"
			style:--n-dur="{(2.4 + seeded(index, 9) * 1.1).toFixed(2)}s"
		/>
	{/each}
</svg>

<style>
	.accent-node {
		transform-box: fill-box;
		transform-origin: center;
	}

	@media (prefers-reduced-motion: no-preference) {
		.accent-node {
			animation: accent-pulse var(--n-dur) ease-in-out var(--n-delay) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes accent-pulse {
		0%,
		100% {
			transform: scale(0.9);
			opacity: 0.72;
		}
		50% {
			transform: scale(1.2);
			opacity: 1;
		}
	}
</style>
