import { animate, inView, scroll, stagger, type DOMKeyframesDefinition } from 'motion';
import type { Attachment } from 'svelte/attachments';

export const MOTION = {
	springCrisp: { type: 'spring', visualDuration: 0.52, bounce: 0.1 } as const,
	springSoft: { type: 'spring', visualDuration: 0.65, bounce: 0.06 } as const,
	easeOut: [0.22, 1, 0.36, 1] as const,
	staggerTight: 0.055,
	staggerCard: 0.085
} as const;

export type SvgMotionProps = {
	/** Default true: loops calmly while visible. Set false to animate once on entry and hold. */
	loop?: boolean;
	class?: import('svelte/elements').ClassValue;
};

/** Deterministic 0..1 pseudo-random number for staggered SVG phase/duration variety. */
export function seeded(index: number, salt = 0): number {
	const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453123;
	return value - Math.floor(value);
}

function prefersReducedMotion(): boolean {
	return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function supportsViewTimeline(): boolean {
	return CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
}

function supportsRootScrollTimeline(): boolean {
	return CSS.supports('animation-timeline: scroll()');
}

export type RevealOptions = {
	y?: number;
	x?: number;
	scale?: number;
	opacity?: number;
	delay?: number;
	duration?: number;
	bounce?: number;
	clipFrom?: string;
	clipTo?: string;
	amount?: 'some' | 'all' | number;
	margin?: `${number}px` | `${number}%` | string;
	/** Animates immediately on mount (use for above-the-fold Hero elements). */
	immediate?: boolean;
	/** Optional selector inside the node to stagger children instead of moving only the wrapper. */
	staggerSelector?: string;
	staggerDelay?: number;
};

/**
 * Progressive-enhancement entrance attachment.
 * Pre-reveal styles are applied in JS only for off-screen nodes so SSR HTML never stays stuck hidden.
 */
export function revealOnView(options: RevealOptions = {}): Attachment<HTMLElement> {
	return (node) => {
		if (prefersReducedMotion()) return;

		const {
			y = 18,
			x = 0,
			scale = 1,
			opacity = 0,
			delay = 0,
			duration = 0.55,
			bounce = 0.08,
			clipFrom,
			clipTo = 'inset(0 0% 0 0)',
			amount = 'some',
			margin = '0px 0px -48px 0px',
			immediate = false,
			staggerSelector,
			staggerDelay = MOTION.staggerTight
		} = options;

		const targets = staggerSelector
			? Array.from(node.querySelectorAll<HTMLElement>(staggerSelector))
			: [node];
		if (targets.length === 0) return;

		const keyframes: DOMKeyframesDefinition = {};
		const initialStyles: Partial<CSSStyleDeclaration> = {};

		if (opacity < 1) {
			keyframes.opacity = [opacity, 1];
			initialStyles.opacity = String(opacity);
		}
		if (x !== 0) {
			keyframes.x = [x, 0];
		}
		if (y !== 0) {
			keyframes.y = [y, 0];
		}
		if (scale !== 1) {
			keyframes.scale = [scale, 1];
		}
		if (clipFrom) {
			keyframes.clipPath = [clipFrom, clipTo];
			initialStyles.clipPath = clipFrom;
		}
		if (x !== 0 || y !== 0 || scale !== 1) {
			const parts: string[] = [];
			if (x !== 0 || y !== 0) parts.push(`translate3d(${x}px, ${y}px, 0)`);
			if (scale !== 1) parts.push(`scale(${scale})`);
			initialStyles.transform = parts.join(' ');
		}

		const play = () => {
			animate(targets, keyframes, {
				type: 'spring',
				visualDuration: duration,
				bounce,
				delay: staggerSelector ? stagger(staggerDelay, { startDelay: delay }) : delay
			});
		};

		// Immediate (Hero) or already above the fold when hydrated: animate smoothly right away.
		const rect = node.getBoundingClientRect();
		if (immediate || rect.top < window.innerHeight * 0.96) {
			if (immediate && opacity === 1) {
				// Keep hero LCP text fully opaque immediately; only animate motion transform/clip.
				play();
				return;
			}
			for (const target of targets) Object.assign(target.style, initialStyles);
			const rafId = requestAnimationFrame(play);
			return () => cancelAnimationFrame(rafId);
		}

		for (const target of targets) Object.assign(target.style, initialStyles);

		let stopObserver: (() => void) | undefined;
		stopObserver = inView(
			node,
			() => {
				play();
				stopObserver?.();
			},
			{ amount, margin: margin as `${number}px` }
		);

		return () => {
			stopObserver?.();
		};
	};
}

/**
 * Animates a horizontal or vertical bar's scale from 0 to its rendered CSS size on view entry.
 */
export function fillBarOnView(
	options: { axis?: 'x' | 'y'; delay?: number; duration?: number; immediate?: boolean } = {}
): Attachment<HTMLElement> {
	return (node) => {
		if (prefersReducedMotion()) return;
		const { axis = 'x', delay = 0.15, duration = 0.75, immediate = false } = options;
		node.style.transformOrigin = axis === 'x' ? 'left center' : 'center top';
		const keyframes: DOMKeyframesDefinition =
			axis === 'x' ? { scaleX: [0, 1] } : { scaleY: [0, 1] };

		const run = () => {
			animate(node, keyframes, { duration, delay, ease: MOTION.easeOut });
		};

		if (immediate || node.getBoundingClientRect().top < window.innerHeight * 0.96) {
			node.style.transform = axis === 'x' ? 'scaleX(0)' : 'scaleY(0)';
			const rafId = requestAnimationFrame(run);
			return () => cancelAnimationFrame(rafId);
		}

		node.style.transform = axis === 'x' ? 'scaleX(0)' : 'scaleY(0)';
		let stopObserver: (() => void) | undefined;
		stopObserver = inView(
			node,
			() => {
				run();
				stopObserver?.();
			},
			{ amount: 'some' }
		);
		return () => stopObserver?.();
	};
}

/**
 * Controls CSS animation playback on inline SVGs:
 * pauses off-screen, when tab is hidden, or under prefers-reduced-motion.
 * When loop is false, marks data-entered once and stops observing after entry.
 */
export function svgViewportPause(loop: boolean): Attachment<Element> {
	return (node) => {
		const el = node as HTMLElement | SVGElement;
		el.setAttribute('data-loop', String(loop));
		el.setAttribute('data-playing', 'false');

		if (prefersReducedMotion()) {
			el.setAttribute('data-entered', 'true');
			return;
		}

		let isVisible = false;
		let hasEntered = false;

		const sync = () => {
			const shouldPlay = isVisible && document.visibilityState === 'visible';
			el.setAttribute('data-playing', String(shouldPlay));
			if (shouldPlay && !hasEntered) {
				hasEntered = true;
				el.setAttribute('data-entered', 'true');
			}
		};

		const observer = new IntersectionObserver(
			([entry]) => {
				isVisible = Boolean(entry?.isIntersecting);
				sync();
				if (!loop && hasEntered) {
					observer.disconnect();
				}
			},
			{ rootMargin: '80px 0px', threshold: 0.01 }
		);

		observer.observe(el);
		const onVisibility = () => sync();
		document.addEventListener('visibilitychange', onVisibility);

		return () => {
			observer.disconnect();
			document.removeEventListener('visibilitychange', onVisibility);
		};
	};
}

/**
 * Scroll-linked parallax: uses native CSS view() timeline when available,
 * falling back to Motion scroll() only on older browsers.
 */
export function parallaxScroll(
	options: { yFrom?: number; yTo?: number; xFrom?: number; xTo?: number } = {}
): Attachment<HTMLElement> {
	return (node) => {
		if (prefersReducedMotion()) return;
		const { yFrom = 0, yTo = 0, xFrom = 0, xTo = 0 } = options;

		if (supportsViewTimeline()) {
			node.style.setProperty('--parallax-y-from', `${yFrom}px`);
			node.style.setProperty('--parallax-y-to', `${yTo}px`);
			node.style.setProperty('--parallax-x-from', `${xFrom}px`);
			node.style.setProperty('--parallax-x-to', `${xTo}px`);
			node.classList.add('parallax-layer');
			return () => {
				node.classList.remove('parallax-layer');
			};
		}

		const animation = animate(node, { x: [xFrom, xTo], y: [yFrom, yTo] }, { ease: 'linear' });
		const stop = scroll(animation, {
			target: node,
			offset: ['start end', 'end start']
		});
		return () => {
			stop();
			animation.cancel();
		};
	};
}

/**
 * Fallback scroll-progress binding for the sticky navbar hairline when CSS scroll() timeline is unsupported.
 */
export function scrollProgressFallback(): Attachment<HTMLElement> {
	return (node) => {
		if (prefersReducedMotion() || supportsRootScrollTimeline()) return;
		const animation = animate(node, { scaleX: [0, 1] }, { ease: 'linear' });
		const stop = scroll(animation);
		return () => {
			stop();
			animation.cancel();
		};
	};
}

/**
 * Smooth ease-out numeric count-up on first viewport entry.
 * SSR and reduced-motion users immediately see the final formatted text.
 */
export function countUpOnView(
	target: number,
	format: (value: number) => string,
	options: { duration?: number; delay?: number } = {}
): Attachment<HTMLElement> {
	return (node) => {
		if (prefersReducedMotion()) {
			node.textContent = format(target);
			return;
		}
		const { duration = 0.9, delay = 0.1 } = options;
		let stopObserver: (() => void) | undefined;
		let anim: ReturnType<typeof animate> | undefined;

		const run = () => {
			anim = animate(0, target, {
				duration,
				delay,
				ease: MOTION.easeOut,
				onUpdate: (latest) => {
					node.textContent = format(Math.round(latest));
				},
				onComplete: () => {
					node.textContent = format(target);
				}
			});
		};

		if (node.getBoundingClientRect().top < window.innerHeight * 0.96) {
			run();
			return () => anim?.stop();
		}

		stopObserver = inView(
			node,
			() => {
				run();
				stopObserver?.();
			},
			{ amount: 'some' }
		);

		return () => {
			stopObserver?.();
			anim?.stop();
		};
	};
}
