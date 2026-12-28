<script lang="ts">
	import { svgViewportPause, type SvgMotionProps } from '../motion/attach.ts';

	let {
		tone,
		loop = true,
		class: className
	}: SvgMotionProps & { tone: 'green' | 'red' } = $props();

	const strokeColor = $derived(tone === 'green' ? '#10b981' : '#ef4444');
	const fillColor = $derived(tone === 'green' ? '#ecfdf5' : '#fef2f2');
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 18 18"
	fill="none"
	aria-hidden="true"
	width="18"
	height="18"
	class={['svg-motion shrink-0 overflow-visible', className]}
	{@attach svgViewportPause(loop)}
>
	<path
		d="M14.5 9.5V13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2h5.5"
		stroke={strokeColor}
		stroke-width="1.6"
		stroke-linecap="round"
		fill={fillColor}
	/>
	<path
		class="check-tick"
		pathLength="1"
		d="M6.2 9.2 8.7 11.7 15.2 4.8"
		stroke={strokeColor}
		stroke-width="1.8"
		stroke-linecap="round"
		stroke-linejoin="round"
	/>
</svg>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.check-tick {
			stroke-dasharray: 1;
			stroke-dashoffset: 0;
			animation: tick-draw 3.6s cubic-bezier(0.22, 1, 0.36, 1) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes tick-draw {
		0% {
			stroke-dashoffset: 1;
		}
		20%,
		100% {
			stroke-dashoffset: 0;
		}
	}
</style>
