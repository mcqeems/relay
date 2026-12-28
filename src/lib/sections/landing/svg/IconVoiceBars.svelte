<script lang="ts">
	import { seeded, svgViewportPause, type SvgMotionProps } from '../motion/attach.ts';

	let { loop = true, class: className }: SvgMotionProps = $props();

	const bars = [
		{ x: 2.5, y: 7.5, h: 5 },
		{ x: 5.9, y: 4.5, h: 11 },
		{ x: 9.3, y: 2.5, h: 15 },
		{ x: 12.7, y: 5.5, h: 9 },
		{ x: 16.1, y: 7.5, h: 5 }
	] as const;
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 20 20"
	aria-hidden="true"
	width="16"
	height="16"
	class={['svg-motion', className]}
	{@attach svgViewportPause(loop)}
>
	{#each bars as bar, index (bar.x)}
		<rect
			class="eq-bar"
			x={bar.x}
			y={bar.y}
			width="2"
			height={bar.h}
			rx="1"
			fill="#ffffff"
			style:--eq-dur="{(0.72 + seeded(index) * 0.42).toFixed(2)}s"
			style:--eq-delay="{(-seeded(index, 5) * 0.8).toFixed(2)}s"
		/>
	{/each}
</svg>

<style>
	.eq-bar {
		transform-box: fill-box;
		transform-origin: center;
	}

	@media (prefers-reduced-motion: no-preference) {
		.eq-bar {
			animation: eq-bounce var(--eq-dur) ease-in-out var(--eq-delay) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes eq-bounce {
		0%,
		100% {
			transform: scaleY(0.82);
		}
		50% {
			transform: scaleY(1.22);
		}
	}
</style>
