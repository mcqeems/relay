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
		<linearGradient id={gradId} x1="0%" y1="50%" x2="100%" y2="50%">
			<stop offset="0%" stop-color="#00C49F" />
			<stop offset="50%" stop-color="#00B4DB" />
			<stop offset="100%" stop-color="#6C28FE" />
		</linearGradient>
	</defs>
	<rect
		x="6"
		y="8"
		width="34"
		height="28"
		rx="4"
		fill="#FFFFFF"
		stroke="#0F172A"
		stroke-width="2.4"
	/>
	<path
		d="M6 12a4 4 0 0 1 4-4h26a4 4 0 0 1 4 4v5H6v-5z"
		fill="url(#{gradId})"
		stroke="#0F172A"
		stroke-width="2.4"
	/>
	<circle class="portal-dot dot-1" cx="11.5" cy="12.5" r="1.4" fill="#0F172A" />
	<circle class="portal-dot dot-2" cx="16.5" cy="12.5" r="1.4" fill="#0F172A" />
	<circle class="portal-dot dot-3" cx="21.5" cy="12.5" r="1.4" fill="#0F172A" />
	<g class="portal-user">
		<circle cx="34" cy="27" r="4.5" fill="#00C49F" stroke="#0F172A" stroke-width="2.2" />
		<path
			d="M26 40c0-4.2 3.6-7 8-7s8 2.8 8 7H26z"
			fill="#00B4DB"
			stroke="#0F172A"
			stroke-width="2.2"
			stroke-linejoin="round"
		/>
	</g>
</svg>

<style>
	.portal-dot {
		transform-box: fill-box;
		transform-origin: center;
	}

	@media (prefers-reduced-motion: no-preference) {
		.portal-dot {
			animation: dot-blink 2.2s ease-in-out var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
		.dot-2 {
			animation-delay: 0.2s;
		}
		.dot-3 {
			animation-delay: 0.4s;
		}

		.portal-user {
			animation: user-bob 3.6s cubic-bezier(0.22, 1, 0.36, 1) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes dot-blink {
		0%,
		60%,
		100% {
			transform: scale(1);
			opacity: 1;
		}
		30% {
			transform: scale(1.38);
			opacity: 0.65;
		}
	}

	@keyframes user-bob {
		0%,
		100% {
			transform: translateY(0);
		}
		18% {
			transform: translateY(-1.8px);
		}
		36% {
			transform: translateY(0);
		}
	}
</style>
