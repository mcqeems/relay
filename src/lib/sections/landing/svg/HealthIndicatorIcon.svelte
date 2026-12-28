<script lang="ts">
	import { svgViewportPause, type SvgMotionProps } from '../motion/attach.ts';

	let { loop = true, class: className }: SvgMotionProps = $props();
	const gradId = $props.id();
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 48 48"
	aria-hidden="true"
	width="42"
	height="42"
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
		class="heart-shell"
		d="M24 41S7 30.8 7 18.5A9.5 9.5 0 0 1 24 12.6 9.5 9.5 0 0 1 41 18.5C41 30.8 24 41 24 41z"
		fill="url(#{gradId})"
		stroke="#0F172A"
		stroke-width="2.4"
		stroke-linejoin="round"
	/>
	<polyline
		points="6,25 16,25 20,17 25,31 29,22 33,25 42,25"
		fill="none"
		stroke="#0F172A"
		stroke-width="2.4"
		stroke-linecap="round"
		stroke-linejoin="round"
		opacity="0.28"
	/>
	<polyline
		class="ecg-trace"
		pathLength="1"
		points="6,25 16,25 20,17 25,31 29,22 33,25 42,25"
		fill="none"
		stroke="#0F172A"
		stroke-width="2.4"
		stroke-linecap="round"
		stroke-linejoin="round"
	/>
</svg>

<style>
	.heart-shell {
		transform-origin: 24px 25px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.heart-shell {
			animation: lub-dub 2.4s ease-in-out var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}

		.ecg-trace {
			stroke-dasharray: 1;
			stroke-dashoffset: 0;
			animation: ecg-sweep 2.4s cubic-bezier(0.35, 0, 0.25, 1) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes lub-dub {
		0%,
		28%,
		100% {
			transform: scale(1);
		}
		12% {
			transform: scale(1.06);
		}
		18% {
			transform: scale(0.99);
		}
		24% {
			transform: scale(1.04);
		}
	}

	@keyframes ecg-sweep {
		0% {
			stroke-dashoffset: 1;
		}
		42%,
		100% {
			stroke-dashoffset: 0;
		}
	}
</style>
