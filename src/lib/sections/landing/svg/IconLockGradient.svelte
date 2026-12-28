<script lang="ts">
	import { svgViewportPause, type SvgMotionProps } from '../motion/attach.ts';

	let { loop = true, class: className }: SvgMotionProps = $props();
	const gradId = $props.id();
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 24 24"
	aria-hidden="true"
	width="24"
	height="24"
	class={['svg-motion shrink-0 overflow-visible', className]}
	{@attach svgViewportPause(loop)}
>
	<defs>
		<linearGradient id={gradId} x1="50%" y1="0%" x2="50%" y2="100%">
			<stop offset="0%" stop-color="#00c49f" />
			<stop offset="55%" stop-color="#1e56ff" />
			<stop offset="100%" stop-color="#6c28fe" />
		</linearGradient>
	</defs>
	<path
		class="lock-shackle"
		d="M8 10V7.5a4 4 0 0 1 8 0V10"
		fill="none"
		stroke="url(#{gradId})"
		stroke-width="2"
		stroke-linecap="round"
	/>
	<path
		class="lock-body"
		d="M5.5 10h13A2.5 2.5 0 0 1 21 12.5v7A2.5 2.5 0 0 1 18.5 22h-13A2.5 2.5 0 0 1 3 19.5v-7A2.5 2.5 0 0 1 5.5 10Zm6.5 4a1.5 1.5 0 0 0-.75 2.8V18a.75.75 0 0 0 1.5 0v-1.2A1.5 1.5 0 0 0 12 14Z"
		fill="url(#{gradId})"
	/>
</svg>

<style>
	.lock-shackle,
	.lock-body {
		transform-box: fill-box;
		transform-origin: center bottom;
	}

	@media (prefers-reduced-motion: no-preference) {
		.lock-shackle {
			animation: shackle-click 3.4s cubic-bezier(0.22, 1, 0.36, 1) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}

		.lock-body {
			animation: lock-settle 3.4s cubic-bezier(0.22, 1, 0.36, 1) var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes shackle-click {
		0% {
			transform: translateY(-2.4px);
		}
		10%,
		78% {
			transform: translateY(0);
		}
		84% {
			transform: translateY(-1.2px);
		}
		92%,
		100% {
			transform: translateY(0);
		}
	}

	@keyframes lock-settle {
		0%,
		6% {
			transform: translateY(0) scale(1);
		}
		12% {
			transform: translateY(0.8px) scale(1.03, 0.96);
		}
		20%,
		100% {
			transform: translateY(0) scale(1);
		}
	}
</style>
