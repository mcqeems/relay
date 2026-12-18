<script lang="ts">
	import foldedRibbonBack from '#lib/assets/svg/etc/folded-ribbon-back.svg';
	import foldedRibbonFront from '#lib/assets/svg/etc/folded-ribbon-front.svg';

	let { size = 'sm' }: { size?: 'sm' | 'md' } = $props();

	const boxClass = $derived(
		size === 'md'
			? 'pointer-events-none absolute -top-[14px] -left-[13px] h-[58px] w-[100px] sm:-top-[17px] sm:-left-[15.5px] sm:h-[70px] sm:w-[120px]'
			: 'pointer-events-none absolute -top-[14px] -left-[13px] h-[58px] w-[100px]'
	);
</script>

<!-- Dark back-folds sit behind the card's border and white fill -->
<img
	src={foldedRibbonBack}
	alt=""
	aria-hidden="true"
	width="100"
	height="58"
	class="{boxClass} -z-10"
/>

<!-- Luminous front ribbon face wraps over the card's sharp top-left corner at (13, 14) -->
<img
	src={foldedRibbonFront}
	alt=""
	aria-hidden="true"
	width="100"
	height="58"
	class="{boxClass} z-10 drop-shadow-[0_1px_2px_rgba(15,23,42,0.1)]"
/>
