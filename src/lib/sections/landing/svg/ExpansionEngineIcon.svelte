<script lang="ts">
	import { svgViewportPause, type SvgMotionProps } from '../motion/attach.ts';

	let { loop = true, class: className }: SvgMotionProps = $props();

	const bars = [
		{ x: 8, y: 30, h: 10, fill: '#00B4DB' },
		{ x: 17, y: 25, h: 15, fill: '#1E56FF' },
		{ x: 26, y: 21, h: 19, fill: '#6C28FE' },
		{ x: 35, y: 16, h: 24, fill: '#00C49F' }
	] as const;
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 48 48"
	aria-hidden="true"
	class={['svg-motion shrink-0 overflow-visible', className]}
	{@attach svgViewportPause(loop)}
>
	{#each bars as bar, index (bar.x)}
		<rect
			class="growth-bar"
			x={bar.x}
			y={bar.y}
			width="6"
			height={bar.h}
			rx="1"
			fill={bar.fill}
			style:--g-delay="{(index * 0.1).toFixed(2)}s"
		/>
	{/each}
	<polyline
		class="trend-line"
		pathLength="1"
		points="9,24 19,15 26,20 39,8"
		fill="none"
		stroke="#0F172A"
		stroke-width="2.4"
		stroke-linecap="round"
		stroke-linejoin="round"
	/>
	<polyline
		class="trend-head"
		points="32,8 39,8 39,15"
		fill="none"
		stroke="#0F172A"
		stroke-width="2.4"
		stroke-linecap="round"
		stroke-linejoin="round"
	/>
	<line x1="6" y1="41" x2="43" y2="41" stroke="#0F172A" stroke-width="2.2" stroke-linecap="round" />
</svg>

<style>
	.growth-bar {
		transform-box: fill-box;
		transform-origin: center bottom;
	}

	.trend-head {
		transform-origin: 39px 8px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.growth-bar {
			animation: bar-grow 3.6s cubic-bezier(0.22, 1, 0.36, 1) var(--g-delay) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}

		.trend-line {
			stroke-dasharray: 1;
			stroke-dashoffset: 0;
			animation: trend-draw 3.6s cubic-bezier(0.22, 1, 0.36, 1) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}

		.trend-head {
			animation: head-pop 3.6s cubic-bezier(0.22, 1, 0.36, 1) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes bar-grow {
		0% {
			transform: scaleY(0.15);
		}
		22%,
		85% {
			transform: scaleY(1);
		}
		93% {
			transform: scaleY(1.06);
		}
		100% {
			transform: scaleY(1);
		}
	}

	@keyframes trend-draw {
		0% {
			stroke-dashoffset: 1;
		}
		28%,
		100% {
			stroke-dashoffset: 0;
		}
	}

	@keyframes head-pop {
		0%,
		22% {
			opacity: 0;
			transform: scale(0.5);
		}
		32%,
		100% {
			opacity: 1;
			transform: scale(1);
		}
	}
</style>
