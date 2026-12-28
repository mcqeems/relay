<script lang="ts">
	import { seeded, svgViewportPause, type SvgMotionProps } from '../motion/attach.ts';

	let { loop = true, class: className }: SvgMotionProps = $props();

	const bars = [
		{ x: 0, y: 12, h: 4, fill: '#2b7de9' },
		{ x: 5, y: 10.5, h: 7, fill: '#2b7de9' },
		{ x: 10, y: 8, h: 12, fill: '#2b7de9' },
		{ x: 15, y: 5, h: 18, fill: '#2b7de9' },
		{ x: 20, y: 2, h: 24, fill: '#2b7de9' },
		{ x: 25, y: 6.5, h: 15, fill: '#2b7de9' },
		{ x: 30, y: 9.5, h: 9, fill: '#2b7de9' },
		{ x: 35, y: 11, h: 6, fill: '#2b7de9' },
		{ x: 40, y: 8.5, h: 11, fill: '#60a5fa' },
		{ x: 45, y: 6, h: 16, fill: '#60a5fa' },
		{ x: 50, y: 10, h: 8, fill: '#cbd5e1' },
		{ x: 55, y: 11.5, h: 5, fill: '#cbd5e1' },
		{ x: 60, y: 9, h: 10, fill: '#cbd5e1' },
		{ x: 65, y: 7, h: 14, fill: '#cbd5e1' },
		{ x: 70, y: 4, h: 20, fill: '#cbd5e1' },
		{ x: 75, y: 7.5, h: 13, fill: '#cbd5e1' },
		{ x: 80, y: 10.5, h: 7, fill: '#cbd5e1' },
		{ x: 85, y: 9.5, h: 9, fill: '#cbd5e1' },
		{ x: 90, y: 6.5, h: 15, fill: '#cbd5e1' },
		{ x: 95, y: 8.5, h: 11, fill: '#cbd5e1' },
		{ x: 100, y: 11, h: 6, fill: '#cbd5e1' },
		{ x: 105, y: 7.5, h: 13, fill: '#cbd5e1' },
		{ x: 110, y: 4.5, h: 19, fill: '#cbd5e1' },
		{ x: 115, y: 8, h: 12, fill: '#cbd5e1' },
		{ x: 120, y: 5.5, h: 17, fill: '#cbd5e1' },
		{ x: 125, y: 9.5, h: 9, fill: '#cbd5e1' },
		{ x: 130, y: 10.5, h: 7, fill: '#cbd5e1' },
		{ x: 135, y: 8.5, h: 11, fill: '#cbd5e1' },
		{ x: 140, y: 6.5, h: 15, fill: '#cbd5e1' },
		{ x: 145, y: 10, h: 8, fill: '#cbd5e1' },
		{ x: 150, y: 11.5, h: 5, fill: '#cbd5e1' }
	] as const;
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 155 28"
	aria-hidden="true"
	width="155"
	height="28"
	class={['svg-motion overflow-visible', className]}
	{@attach svgViewportPause(loop)}
>
	{#each bars as bar, index (bar.x)}
		<rect
			class="wave-bar"
			x={bar.x}
			y={bar.y}
			width="2.4"
			height={bar.h}
			rx="1.2"
			fill={bar.fill}
			style:--bar-dur="{(0.95 + seeded(index) * 0.65).toFixed(2)}s"
			style:--bar-delay="{(-seeded(index, 2) * 1.4).toFixed(2)}s"
			style:--bar-amp={(0.42 + seeded(index, 3) * 0.35).toFixed(2)}
			style:--bar-peak={(1.08 + seeded(index, 4) * 0.24).toFixed(2)}
			style:--tint-delay="{(index * 0.085).toFixed(2)}s"
		/>
	{/each}
</svg>

<style>
	.wave-bar {
		transform-box: fill-box;
		transform-origin: center;
	}

	@media (prefers-reduced-motion: no-preference) {
		.wave-bar {
			animation: voice-bar-pulse var(--bar-dur) ease-in-out var(--bar-delay) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}

		:global(svg[data-loop='true']) .wave-bar {
			animation:
				voice-bar-pulse var(--bar-dur) ease-in-out var(--bar-delay) infinite both,
				voice-bar-playhead 3.2s linear var(--tint-delay) infinite both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes voice-bar-pulse {
		0%,
		100% {
			transform: scaleY(1);
		}
		30% {
			transform: scaleY(var(--bar-peak));
		}
		62% {
			transform: scaleY(var(--bar-amp));
		}
		82% {
			transform: scaleY(1.12);
		}
	}

	@keyframes voice-bar-playhead {
		0%,
		14% {
			fill: #2b7de9;
		}
		24% {
			fill: #60a5fa;
		}
		38%,
		100% {
			fill: #cbd5e1;
		}
	}
</style>
