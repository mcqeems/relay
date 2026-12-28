<script lang="ts">
	import { svgViewportPause, type SvgMotionProps } from '../motion/attach.ts';

	let {
		theme = 'light',
		loop = true,
		class: className
	}: SvgMotionProps & { theme?: 'light' | 'dark' } = $props();
	const gradId = $props.id();

	const stroke = $derived(theme === 'dark' ? '#F1F5F9' : '#0F172A');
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
	<rect
		x="8"
		y="8"
		width="6"
		height="32"
		rx="3"
		fill="url(#{gradId})"
		{stroke}
		stroke-width="2.2"
	/>
	<rect
		x="34"
		y="8"
		width="6"
		height="32"
		rx="3"
		fill="url(#{gradId})"
		{stroke}
		stroke-width="2.2"
	/>
	<g class="gate-arrows">
		<line x1="18" y1="24" x2="30" y2="24" {stroke} stroke-width="2.4" stroke-linecap="round" />
		<polyline
			points="22,19 17,24 22,29"
			fill="none"
			{stroke}
			stroke-width="2.4"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
		<polyline
			points="26,19 31,24 26,29"
			fill="none"
			{stroke}
			stroke-width="2.4"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
	</g>
</svg>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.gate-arrows {
			animation: bridge-sync 2.6s ease-in-out var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes bridge-sync {
		0%,
		100% {
			transform: translateX(0);
		}
		25% {
			transform: translateX(1.6px);
		}
		75% {
			transform: translateX(-1.6px);
		}
	}
</style>
