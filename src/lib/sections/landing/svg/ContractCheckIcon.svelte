<script lang="ts">
	import { svgViewportPause, type SvgMotionProps } from '../motion/attach.ts';

	let { loop = true, class: className }: SvgMotionProps = $props();
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 32 32"
	fill="none"
	aria-hidden="true"
	width="32"
	height="32"
	class={['svg-motion shrink-0 overflow-visible', className]}
	{@attach svgViewportPause(loop)}
>
	<rect
		x="5"
		y="4"
		width="17"
		height="22"
		rx="3"
		stroke="#4f46e5"
		stroke-width="1.8"
		fill="#eef2ff"
	/>
	<path
		d="M9.5 10.5h8M9.5 14.5h6M9.5 18.5h4"
		stroke="#6366f1"
		stroke-width="1.6"
		stroke-linecap="round"
	/>
	<g class="badge-seal">
		<circle cx="22.5" cy="22.5" r="5.5" fill="#1e56ff" stroke="#ffffff" stroke-width="1.5" />
		<path
			class="badge-tick"
			pathLength="1"
			d="M20.2 22.6 21.8 24.2 25 21"
			stroke="#ffffff"
			stroke-width="1.7"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
	</g>
</svg>

<style>
	.badge-seal {
		transform-origin: 22.5px 22.5px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.badge-seal {
			animation: seal-pop 3.6s cubic-bezier(0.22, 1, 0.36, 1) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}

		.badge-tick {
			stroke-dasharray: 1;
			stroke-dashoffset: 0;
			animation: tick-sweep 3.6s cubic-bezier(0.22, 1, 0.36, 1) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes seal-pop {
		0%,
		78%,
		100% {
			transform: scale(1);
		}
		10% {
			transform: scale(1.12);
		}
		20% {
			transform: scale(1);
		}
	}

	@keyframes tick-sweep {
		0% {
			stroke-dashoffset: 1;
		}
		22%,
		100% {
			stroke-dashoffset: 0;
		}
	}
</style>
