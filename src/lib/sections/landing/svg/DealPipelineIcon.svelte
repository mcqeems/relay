<script lang="ts">
	import { svgViewportPause, type SvgMotionProps } from '../motion/attach.ts';

	let { loop = true, class: className }: SvgMotionProps = $props();
	const gradId = $props.id();
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 48 48"
	aria-hidden="true"
	class={['svg-motion shrink-0 overflow-visible', className]}
	{@attach svgViewportPause(loop)}
>
	<defs>
		<linearGradient id={gradId} x1="50%" y1="0%" x2="50%" y2="100%">
			<stop offset="0%" stop-color="#00C49F" />
			<stop offset="50%" stop-color="#00B4DB" />
			<stop offset="100%" stop-color="#6C28FE" />
		</linearGradient>
	</defs>
	<path
		class="funnel-lid"
		d="M7 9h34l-3 7H10L7 9z"
		fill="#00C49F"
		stroke="#0F172A"
		stroke-width="2.4"
		stroke-linejoin="round"
	/>
	<path
		class="funnel-body"
		d="M12 20h24l-8 11v8l-8 3V31l-8-11z"
		fill="url(#{gradId})"
		stroke="#0F172A"
		stroke-width="2.4"
		stroke-linejoin="round"
	/>
</svg>

<style>
	.funnel-lid,
	.funnel-body {
		transform-box: fill-box;
		transform-origin: center top;
	}

	@media (prefers-reduced-motion: no-preference) {
		.funnel-lid {
			animation: funnel-drop 3.4s cubic-bezier(0.22, 1, 0.36, 1) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}

		.funnel-body {
			animation: funnel-pulse 3.4s ease-in-out var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes funnel-drop {
		0%,
		65%,
		100% {
			transform: translateY(0);
		}
		12% {
			transform: translateY(-2px);
		}
		24% {
			transform: translateY(0.6px);
		}
		34% {
			transform: translateY(0);
		}
	}

	@keyframes funnel-pulse {
		0%,
		65%,
		100% {
			transform: scaleY(1);
		}
		24% {
			transform: scaleY(0.96);
		}
		38% {
			transform: scaleY(1);
		}
	}
</style>
