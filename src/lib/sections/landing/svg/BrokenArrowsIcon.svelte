<script lang="ts">
	import { svgViewportPause, type SvgMotionProps } from '../motion/attach.ts';

	let { loop = true, class: className }: SvgMotionProps = $props();
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 24 24"
	fill="none"
	stroke="#94a3b8"
	stroke-width="1.8"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
	width="24"
	height="24"
	class={['svg-motion overflow-visible', className]}
	{@attach svgViewportPause(loop)}
>
	<path d="M5 5l14 14" opacity="0.55" />
	<g class="arrow-top-right">
		<path d="M19 5l-5 5" />
		<path d="M15 5h4v4" />
	</g>
	<g class="arrow-bottom-left">
		<path d="M10 14l-5 5" />
		<path d="M5 15v4h4" />
	</g>
</svg>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.arrow-top-right {
			animation: pull-tr 2.8s cubic-bezier(0.77, 0, 0.175, 1) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}

		.arrow-bottom-left {
			animation: pull-bl 2.8s cubic-bezier(0.77, 0, 0.175, 1) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes pull-tr {
		0%,
		100% {
			transform: translate(0, 0);
		}
		35%,
		50% {
			transform: translate(1.6px, -1.6px);
		}
	}

	@keyframes pull-bl {
		0%,
		100% {
			transform: translate(0, 0);
		}
		35%,
		50% {
			transform: translate(-1.6px, 1.6px);
		}
	}
</style>
