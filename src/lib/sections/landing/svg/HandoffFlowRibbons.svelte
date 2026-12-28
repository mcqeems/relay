<script lang="ts">
	import { svgViewportPause, type SvgMotionProps } from '../motion/attach.ts';

	let { loop = true, class: className }: SvgMotionProps = $props();
	const uid = $props.id();
	const gradHId = `${uid}-h`;
	const gradRevId = `${uid}-rev`;
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 960 190"
	aria-hidden="true"
	class={['svg-motion overflow-visible', className]}
	{@attach svgViewportPause(loop)}
>
	<defs>
		<linearGradient id={gradHId} x1="0%" y1="50%" x2="100%" y2="50%">
			<stop offset="0%" stop-color="#00C49F" />
			<stop offset="35%" stop-color="#00B4DB" />
			<stop offset="70%" stop-color="#1E56FF" />
			<stop offset="100%" stop-color="#6C28FE" />
		</linearGradient>
		<linearGradient id={gradRevId} x1="0%" y1="50%" x2="100%" y2="50%">
			<stop offset="0%" stop-color="#6C28FE" />
			<stop offset="40%" stop-color="#1E56FF" />
			<stop offset="75%" stop-color="#00B4DB" />
			<stop offset="100%" stop-color="#00C49F" />
		</linearGradient>
	</defs>
	<path
		class="ribbon ribbon-1"
		d="M -260,120 C -170,60 -84,219 0,150 C 140,35 280,165 440,95 C 580,35 720,165 960,55 C 1080,0 1160,130 1220,115"
		fill="none"
		stroke="url(#{gradRevId})"
		stroke-width="18"
		stroke-linecap="round"
	/>
	<path
		class="ribbon ribbon-2"
		d="M -260,65 C -175,40 -90,129 0,92 C 180,18 320,178 510,82 C 670,2 790,152 960,118 C 1045,101 1140,15 1220,60"
		fill="none"
		stroke="url(#{gradHId})"
		stroke-width="13"
		stroke-linecap="round"
		opacity="0.88"
	/>
	<path
		class="ribbon ribbon-3"
		d="M -260,145 C -175,165 -95,98 0,118 C 190,158 340,24 540,126 C 700,192 820,66 960,26 C 1030,6 1135,10 1220,115"
		fill="none"
		stroke="url(#{gradRevId})"
		stroke-width="8"
		stroke-linecap="round"
		opacity="0.72"
	/>
</svg>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.ribbon-1 {
			animation: ribbon-drift-a 9s ease-in-out var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
		.ribbon-2 {
			animation: ribbon-drift-b 11s ease-in-out var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
		.ribbon-3 {
			animation: ribbon-drift-c 7.5s ease-in-out var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes ribbon-drift-a {
		0%,
		100% {
			transform: translate3d(0, 0, 0);
		}
		50% {
			transform: translate3d(14px, -10px, 0);
		}
	}

	@keyframes ribbon-drift-b {
		0%,
		100% {
			transform: translate3d(0, 0, 0);
		}
		50% {
			transform: translate3d(-16px, 9px, 0);
		}
	}

	@keyframes ribbon-drift-c {
		0%,
		100% {
			transform: translate3d(0, 0, 0);
		}
		50% {
			transform: translate3d(10px, 12px, 0);
		}
	}
</style>
