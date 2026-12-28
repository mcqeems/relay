<script lang="ts">
	import { svgViewportPause, type SvgMotionProps } from '../motion/attach.ts';

	let { loop = true, class: className }: SvgMotionProps = $props();
	const gradId = $props.id();
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 185 84"
	aria-hidden="true"
	width="185"
	height="84"
	class={['svg-motion overflow-visible', className]}
	{@attach svgViewportPause(loop)}
>
	<defs>
		<linearGradient id={gradId} x1="0%" y1="15%" x2="0%" y2="100%">
			<stop offset="0%" stop-color="#ef4444" stop-opacity="0.24" />
			<stop offset="100%" stop-color="#ef4444" stop-opacity="0" />
		</linearGradient>
	</defs>
	<path
		class="churn-area"
		d="M4 18C32 18 46 38 66 47c16 7 28-10 46-4 17 5 33 21 51 28v8H4Z"
		fill="url(#{gradId})"
	/>
	<path d="M4 6v73h172" fill="none" stroke="#cbd5e1" stroke-width="1.5" />
	<path
		class="churn-line"
		pathLength="1"
		d="M4 18C32 18 46 38 66 47c16 7 28-10 46-4 17 5 33 21 50 27"
		fill="none"
		stroke="#e5534b"
		stroke-width="2.5"
		stroke-linecap="round"
	/>
	<polygon class="churn-arrow" points="156,76 168,72 162,62" fill="#e5534b" />
	<g class="churn-warning">
		<path
			d="M148 10.5c1.1-2 3.9-2 5 0l10.8 19.2c1.1 1.9-.3 4.3-2.5 4.3h-21.6c-2.2 0-3.6-2.4-2.5-4.3Z"
			fill="#e5534b"
		/>
		<rect x="149.4" y="18.2" width="2.2" height="7.6" rx="1.1" fill="#ffffff" />
		<circle cx="150.5" cy="29.3" r="1.3" fill="#ffffff" />
	</g>
</svg>

<style>
	.churn-arrow,
	.churn-warning {
		transform-box: fill-box;
		transform-origin: center;
	}

	@media (prefers-reduced-motion: no-preference) {
		.churn-area {
			animation: churn-area-in 3.8s cubic-bezier(0.22, 1, 0.36, 1) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}

		.churn-line {
			stroke-dasharray: 1;
			stroke-dashoffset: 0;
			animation: churn-draw 3.8s cubic-bezier(0.22, 1, 0.36, 1) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}

		.churn-arrow {
			animation: churn-tip-pop 3.8s cubic-bezier(0.22, 1, 0.36, 1) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}

		.churn-warning {
			animation: warning-buzz 3.8s ease-in-out var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes churn-area-in {
		0% {
			opacity: 0;
		}
		28%,
		90% {
			opacity: 1;
		}
		100% {
			opacity: 1;
		}
	}

	@keyframes churn-draw {
		0% {
			stroke-dashoffset: 1;
		}
		30%,
		100% {
			stroke-dashoffset: 0;
		}
	}

	@keyframes churn-tip-pop {
		0%,
		24% {
			opacity: 0;
			transform: scale(0.4);
		}
		34%,
		100% {
			opacity: 1;
			transform: scale(1);
		}
	}

	@keyframes warning-buzz {
		0%,
		34%,
		56%,
		100% {
			transform: rotate(0deg) scale(1);
		}
		39% {
			transform: rotate(-4deg) scale(1.06);
		}
		43% {
			transform: rotate(4deg) scale(1.06);
		}
		47% {
			transform: rotate(-3deg) scale(1.03);
		}
		51% {
			transform: rotate(2deg) scale(1);
		}
	}
</style>
