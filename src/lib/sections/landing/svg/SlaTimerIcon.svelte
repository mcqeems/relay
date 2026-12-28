<script lang="ts">
	import { svgViewportPause, type SvgMotionProps } from '../motion/attach.ts';

	let {
		theme = 'light',
		loop = true,
		class: className
	}: SvgMotionProps & { theme?: 'light' | 'dark' } = $props();
	const gradId = $props.id();

	const stroke = $derived(theme === 'dark' ? '#F1F5F9' : '#0F172A');
	const dialFill = $derived(theme === 'dark' ? '#1E293B' : '#FFFFFF');
	const stop0 = $derived(theme === 'dark' ? '#2DD4BF' : '#00C49F');
	const stop50 = $derived(theme === 'dark' ? '#38BDF8' : '#00B4DB');
	const stop100 = $derived(theme === 'dark' ? '#A78BFA' : '#6C28FE');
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
			<stop offset="0%" stop-color={stop0} />
			<stop offset="50%" stop-color={stop50} />
			<stop offset="100%" stop-color={stop100} />
		</linearGradient>
	</defs>
	<g class="timer-crown">
		<line x1="19" y1="6" x2="29" y2="6" {stroke} stroke-width="2.6" stroke-linecap="round" />
		<line x1="24" y1="6" x2="24" y2="11" {stroke} stroke-width="2.6" stroke-linecap="round" />
	</g>
	<line x1="35" y1="12" x2="39" y2="15" {stroke} stroke-width="2.6" stroke-linecap="round" />
	<circle cx="24" cy="27" r="15" fill={dialFill} {stroke} stroke-width="2.4" />
	<path class="timer-wedge" d="M24 27V15a12 12 0 0 1 10.4 18L24 27z" fill="url(#{gradId})" />
	<g class="timer-hand">
		<line x1="24" y1="27" x2="24" y2="18" {stroke} stroke-width="2.4" stroke-linecap="round" />
	</g>
	<line x1="24" y1="27" x2="31" y2="31" {stroke} stroke-width="2.4" stroke-linecap="round" />
</svg>

<style>
	.timer-hand {
		transform-origin: 24px 27px;
	}

	.timer-wedge {
		transform-origin: 24px 27px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.timer-hand {
			animation: clock-sweep 4.8s cubic-bezier(0.22, 1, 0.36, 1) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}

		.timer-crown {
			animation: crown-tap 4.8s ease-in-out var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}

		.timer-wedge {
			animation: wedge-pulse 4.8s ease-in-out var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes clock-sweep {
		0% {
			transform: rotate(0deg);
		}
		25% {
			transform: rotate(90deg);
		}
		50% {
			transform: rotate(180deg);
		}
		75% {
			transform: rotate(270deg);
		}
		100% {
			transform: rotate(360deg);
		}
	}

	@keyframes crown-tap {
		0%,
		8%,
		100% {
			transform: translateY(0);
		}
		4% {
			transform: translateY(1.2px);
		}
	}

	@keyframes wedge-pulse {
		0%,
		100% {
			opacity: 0.85;
		}
		50% {
			opacity: 1;
		}
	}
</style>
