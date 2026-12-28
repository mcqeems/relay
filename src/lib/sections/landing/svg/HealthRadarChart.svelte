<script lang="ts">
	import { svgViewportPause, type SvgMotionProps } from '../motion/attach.ts';

	let { loop = true, class: className }: SvgMotionProps = $props();
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 80 80"
	aria-hidden="true"
	width="74"
	height="74"
	class={['svg-motion shrink-0 overflow-visible', className]}
	{@attach svgViewportPause(loop)}
>
	<g class="radar-grid">
		<polygon
			points="40.00,8.00 67.70,24.00 67.70,56.00 40.00,72.00 12.30,56.00 12.30,24.00"
			fill="none"
			stroke="#cbd5e1"
			stroke-width="1"
		/>
		<polygon
			points="40.00,16.96 59.94,28.48 59.94,51.52 40.00,63.04 20.06,51.52 20.06,28.48"
			fill="none"
			stroke="#cbd5e1"
			stroke-width="1"
		/>
		<polygon
			points="40.00,25.60 52.47,32.80 52.47,47.20 40.00,54.40 27.54,47.20 27.54,32.80"
			fill="none"
			stroke="#cbd5e1"
			stroke-width="1"
		/>
		<line x1="40" y1="40" x2="40" y2="8" stroke="#e2e8f0" stroke-width="0.9" />
		<line x1="40" y1="40" x2="67.7" y2="24" stroke="#e2e8f0" stroke-width="0.9" />
		<line x1="40" y1="40" x2="67.7" y2="56" stroke="#e2e8f0" stroke-width="0.9" />
		<line x1="40" y1="40" x2="40" y2="72" stroke="#e2e8f0" stroke-width="0.9" />
		<line x1="40" y1="40" x2="12.3" y2="56" stroke="#e2e8f0" stroke-width="0.9" />
		<line x1="40" y1="40" x2="12.3" y2="24" stroke="#e2e8f0" stroke-width="0.9" />
	</g>
	<polygon
		class="radar-shape"
		points="40,14 62,27 61,51 40,66 19,50 28,31"
		fill="#00c49f"
		fill-opacity="0.24"
		stroke="#00a887"
		stroke-width="1.8"
		stroke-linejoin="round"
	/>
	<g class="radar-dots">
		<circle cx="40" cy="14" r="2.2" fill="#00a887" />
		<circle cx="62" cy="27" r="2.2" fill="#00a887" />
		<circle cx="61" cy="51" r="2.2" fill="#00a887" />
		<circle cx="40" cy="66" r="2.2" fill="#00a887" />
		<circle cx="19" cy="50" r="2.2" fill="#00a887" />
		<circle cx="28" cy="31" r="2.2" fill="#00a887" />
	</g>
</svg>

<style>
	.radar-shape,
	.radar-dots,
	.radar-grid {
		transform-origin: 40px 40px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.radar-grid {
			animation: grid-expand 0.7s cubic-bezier(0.22, 1, 0.36, 1) 1 both;
			animation-play-state: var(--svg-play);
		}

		.radar-shape,
		.radar-dots {
			animation:
				radar-enter 0.85s cubic-bezier(0.22, 1, 0.36, 1) 0.1s 1 both,
				radar-breathe 3.8s ease-in-out 0.95s var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}

		:global(svg[data-loop='false']) .radar-shape,
		:global(svg[data-loop='false']) .radar-dots {
			animation: radar-enter 0.85s cubic-bezier(0.22, 1, 0.36, 1) 0.1s 1 both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes grid-expand {
		from {
			transform: scale(0.84);
			opacity: 0.4;
		}
		to {
			transform: scale(1);
			opacity: 1;
		}
	}

	@keyframes radar-enter {
		from {
			transform: scale(0.18);
			opacity: 0;
		}
		to {
			transform: scale(1);
			opacity: 1;
		}
	}

	@keyframes radar-breathe {
		0%,
		100% {
			transform: scale(1);
		}
		50% {
			transform: scale(1.06, 0.97) rotate(1.5deg);
		}
	}
</style>
