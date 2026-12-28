<script lang="ts">
	import { seeded, svgViewportPause, type SvgMotionProps } from '../motion/attach.ts';

	let {
		variant = 3,
		loop = true,
		class: className
	}: SvgMotionProps & { variant?: 3 | 4 } = $props();

	const nodes = $derived([
		{ cx: 95, cy: 20, r: 10, fill: '#00C49F' },
		{ cx: 160, cy: 57, r: 10, fill: '#00B4DB' },
		{ cx: 160, cy: 132, r: 10, fill: '#1E56FF' },
		{ cx: 95, cy: 170, r: 10, fill: '#6C28FE' },
		{ cx: 30, cy: 132, r: 10, fill: '#6C28FE' },
		{ cx: 30, cy: 57, r: 10, fill: '#00C49F' },
		{ cx: 95, cy: 95, r: 11, fill: variant === 4 ? '#00B4DB' : '#1E56FF' }
	]);
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 190 190"
	aria-hidden="true"
	class={['svg-motion overflow-visible', className]}
	{@attach svgViewportPause(loop)}
>
	<g
		stroke="#1E56FF"
		stroke-width={variant === 4 ? 1.5 : 1.8}
		opacity={variant === 4 ? 0.65 : 0.7}
		fill="none"
	>
		<polygon points="95,20 160,57 160,132 95,170 30,132 30,57" />
		{#if variant === 4}
			<polygon points="95,20 160,132 30,132" />
			<polygon points="95,170 160,57 30,57" />
		{/if}
		<line x1="95" y1="20" x2="95" y2="170" />
		<line x1="30" y1="57" x2="160" y2="132" />
		<line x1="160" y1="57" x2="30" y2="132" />
	</g>
	{#each nodes as node, index (`${node.cx}-${node.cy}`)}
		<circle
			class="hex-node"
			cx={node.cx}
			cy={node.cy}
			r={node.r}
			fill={node.fill}
			style:--node-delay="{(-seeded(index, variant) * 3.2).toFixed(2)}s"
			style:--node-dur="{(2.6 + seeded(index, variant + 2) * 1.4).toFixed(2)}s"
		/>
	{/each}
</svg>

<style>
	.hex-node {
		transform-box: fill-box;
		transform-origin: center;
	}

	@media (prefers-reduced-motion: no-preference) {
		.hex-node {
			animation: node-pulse var(--node-dur) ease-in-out var(--node-delay) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes node-pulse {
		0%,
		100% {
			transform: scale(0.92);
			opacity: 0.75;
		}
		50% {
			transform: scale(1.16);
			opacity: 1;
		}
	}
</style>
