<script lang="ts">
	import { svgViewportPause, type SvgMotionProps } from '../motion/attach.ts';

	let { loop = true, class: className }: SvgMotionProps = $props();
	const gradId = $props.id();

	const coords = [6, 20.5, 35, 49.5, 64, 78.5, 93] as const;
	const rowOpacities = [0.5, 0.5, 0.52, 0.44, 0.36, 0.28, 0.2] as const;
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 100 100"
	aria-hidden="true"
	width="104"
	height="104"
	class={['svg-motion', className]}
	{@attach svgViewportPause(loop)}
>
	<defs>
		<linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
			<stop offset="0%" stop-color="#94a3b8" />
			<stop offset="55%" stop-color="#38bdf8" />
			<stop offset="100%" stop-color="#6c28fe" />
		</linearGradient>
	</defs>
	{#each coords as cy, row (cy)}
		{#each coords as cx, col (cx)}
			<circle
				class="matrix-dot"
				{cx}
				{cy}
				r="2.4"
				fill={row < 2 ? '#ffffff' : `url(#${gradId})`}
				fill-opacity={rowOpacities[row]}
				style:--dot-delay="{((row + col) * 0.14).toFixed(2)}s"
			/>
		{/each}
	{/each}
</svg>

<style>
	.matrix-dot {
		transform-box: fill-box;
		transform-origin: center;
	}

	@media (prefers-reduced-motion: no-preference) {
		.matrix-dot {
			animation: dot-wave 3.4s ease-in-out var(--dot-delay) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes dot-wave {
		0%,
		55%,
		100% {
			transform: scale(1);
			opacity: 0.72;
		}
		22% {
			transform: scale(1.42);
			opacity: 1;
		}
	}
</style>
