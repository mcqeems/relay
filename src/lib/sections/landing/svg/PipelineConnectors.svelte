<script lang="ts">
	import { svgViewportPause, type SvgMotionProps } from '../motion/attach.ts';

	let { loop = true, class: className }: SvgMotionProps = $props();
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 300 96"
	preserveAspectRatio="none"
	fill="none"
	stroke="#94a3b8"
	stroke-width="1.4"
	aria-hidden="true"
	class={['svg-motion', className]}
	{@attach svgViewportPause(loop)}
>
	<path class="connector-line" pathLength="1" d="M90 20h18" />
	<path d="M104 17l4 3-4 3" />
	<path class="connector-line delay-1" pathLength="1" d="M96 20v44q0 6 6 6h6" />
	<path d="M104 67l4 3-4 3" />
	<path class="connector-line delay-2" pathLength="1" d="M192 20h18" />
	<path d="M206 17l4 3-4 3" />
	<path class="connector-line delay-3" pathLength="1" d="M192 70h4q6 0 6-6V26q0-6 6-6h2" />

	<!-- Subtle traveling signal pulses along the main connectors -->
	<path class="signal-pulse" pathLength="1" d="M90 20h18" stroke="#1e56ff" stroke-width="1.8" />
	<path
		class="signal-pulse delay-1"
		pathLength="1"
		d="M96 20v44q0 6 6 6h6"
		stroke="#00b4db"
		stroke-width="1.8"
	/>
	<path
		class="signal-pulse delay-2"
		pathLength="1"
		d="M192 20h18"
		stroke="#00c49f"
		stroke-width="1.8"
	/>
	<path
		class="signal-pulse delay-3"
		pathLength="1"
		d="M192 70h4q6 0 6-6V26q0-6 6-6h2"
		stroke="#00c49f"
		stroke-width="1.8"
	/>
</svg>

<style>
	.signal-pulse {
		opacity: 0;
	}

	@media (prefers-reduced-motion: no-preference) {
		.connector-line {
			stroke-dasharray: 1;
			stroke-dashoffset: 0;
			animation: line-draw 0.8s cubic-bezier(0.22, 1, 0.36, 1) 1 both;
			animation-play-state: var(--svg-play);
		}

		.signal-pulse {
			opacity: 1;
			stroke-dasharray: 0.28 1;
			stroke-dashoffset: 1.28;
			animation: signal-flow 2.8s cubic-bezier(0.45, 0, 0.55, 1) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}

		.delay-1 {
			animation-delay: 0.16s;
		}
		.delay-2 {
			animation-delay: 0.48s;
		}
		.delay-3 {
			animation-delay: 0.64s;
		}
	}

	@keyframes line-draw {
		from {
			stroke-dashoffset: 1;
		}
		to {
			stroke-dashoffset: 0;
		}
	}

	@keyframes signal-flow {
		0% {
			stroke-dashoffset: 1.28;
			opacity: 0;
		}
		15% {
			opacity: 0.95;
		}
		55% {
			stroke-dashoffset: -0.35;
			opacity: 0.95;
		}
		65%,
		100% {
			stroke-dashoffset: -0.35;
			opacity: 0;
		}
	}
</style>
