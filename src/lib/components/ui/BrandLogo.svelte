<script lang="ts">
	import logoMark from '#lib/assets/svg/logos/relay-logo-full-color.svg';

	let { variant = 'light' }: { variant?: 'light' | 'dark' } = $props();
</script>

<span class="inline-flex items-center gap-2.5">
	<img src={logoMark} alt="" aria-hidden="true" width="36" height="36" class="size-9 shrink-0" />
	<span class="flex flex-col">
		<span
			class={[
				'font-display text-lg leading-none font-extrabold tracking-[0.06em]',
				variant === 'dark' ? 'text-brand-surface' : 'text-brand-slate'
			]}
		>
			RELAY
		</span>
		<span
			class={[
				'mt-0.5 text-[9px] font-semibold tracking-[0.14em] uppercase',
				variant === 'dark' ? 'text-slate-300' : 'text-slate-600'
			]}
		>
			REVENUE-TO-ONBOARDING CRM
		</span>
	</span>
</span>
