<script lang="ts">
	import { svgViewportPause, type SvgMotionProps } from '../motion/attach.ts';

	let { loop = true, class: className }: SvgMotionProps = $props();

	const chevrons = [
		{ points: '0,0 24,0 44,34 24,68 0,68 20,34', fill: '#00C49F' },
		{ points: '34,0 58,0 78,34 58,68 34,68 54,34', fill: '#00B4DB' },
		{ points: '68,0 92,0 112,34 92,68 68,68 88,34', fill: '#1E56FF' },
		{ points: '102,0 126,0 146,34 126,68 102,68 122,34', fill: '#6C28FE' }
	] as const;
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 156 76"
	aria-hidden="true"
	width="40"
	height="20"
	class={['svg-motion overflow-visible', className]}
	{@attach svgViewportPause(loop)}
>
	<g transform="translate(5, 4)">
		{#each chevrons as chevron, index (chevron.fill)}
			<polygon
				class="chevron-step"
				points={chevron.points}
				fill={chevron.fill}
				style:--step-delay="{(index * 0.16).toFixed(2)}s"
			/>
		{/each}
	</g>
</svg>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.chevron-step {
			animation: chevron-chase 1.9s cubic-bezier(0.22, 1, 0.36, 1) var(--step-delay) var(--svg-iter)
				both;
			animation-play-state: var(--svg-play);
		}

		:global(svg[data-loop='false']) .chevron-step {
			animation: chevron-enter 0.6s cubic-bezier(0.22, 1, 0.36, 1) var(--step-delay) 1 both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes chevron-chase {
		0%,
		65%,
		100% {
			opacity: 0.45;
			transform: translateX(0);
		}
		24% {
			opacity: 1;
			transform: translateX(3px);
		}
	}

	@keyframes chevron-enter {
		from {
			opacity: 0;
			transform: translateX(-6px);
		}
		to {
			opacity: 1;
			transform: translateX(0);
		}
	}
</style>
