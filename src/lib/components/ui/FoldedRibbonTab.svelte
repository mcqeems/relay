<script lang="ts">
	let { size = 'sm' }: { size?: 'sm' | 'md' } = $props();
	const uid = $props.id();

	const boxClass = $derived(
		size === 'md'
			? 'pointer-events-none absolute -top-[14px] -left-[13px] h-[58px] w-[100px] sm:-top-[17px] sm:-left-[15.5px] sm:h-[70px] sm:w-[120px]'
			: 'pointer-events-none absolute -top-[14px] -left-[13px] h-[58px] w-[100px]'
	);
</script>

<!-- Dark back-folds sit behind the card's border and white fill -->
<svg aria-hidden="true" viewBox="0 0 100 58" class="{boxClass} -z-10">
	<defs>
		<linearGradient id="{uid}-left" x1="15%" y1="30%" x2="85%" y2="95%">
			<stop offset="0%" stop-color="#045a62" />
			<stop offset="55%" stop-color="#09888e" />
			<stop offset="100%" stop-color="#046c72" />
		</linearGradient>
		<linearGradient id="{uid}-right" x1="15%" y1="100%" x2="88%" y2="10%">
			<stop offset="0%" stop-color="#0c4282" />
			<stop offset="60%" stop-color="#185ea4" />
			<stop offset="100%" stop-color="#114b8c" />
		</linearGradient>
	</defs>
	<path d="M0 35h20v23H10A10 10 0 0 1 0 48Z" fill="url(#{uid}-left)" />
	<path d="M70 0h18a12 12 0 0 1 12 12v10H70Z" fill="url(#{uid}-right)" />
</svg>

<!-- Luminous front ribbon face wraps over the card's sharp top-left corner at (13, 14) -->
<svg
	aria-hidden="true"
	viewBox="0 0 100 58"
	class="{boxClass} z-10 drop-shadow-[0_1px_2px_rgba(15,23,42,0.1)]"
>
	<defs>
		<linearGradient id="{uid}-front" x1="0%" y1="40%" x2="92%" y2="18%">
			<stop offset="0%" stop-color="#00c49f" />
			<stop offset="40%" stop-color="#12a2c7" />
			<stop offset="82%" stop-color="#1878ea" />
			<stop offset="100%" stop-color="#1b6be6" />
		</linearGradient>
	</defs>
	<path
		d="M0 48V11A11 11 0 0 1 11 0h77c-4 .5-8.5 8.5-13 19.5C70 31 63.5 35 53 35H13Z"
		fill="url(#{uid}-front)"
	/>
</svg>
