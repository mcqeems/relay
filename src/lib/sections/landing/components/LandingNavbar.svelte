<script lang="ts">
	import { fly } from 'svelte/transition';
	import closeIcon from '#lib/assets/svg/etc/icon-close.svg';
	import menuIcon from '#lib/assets/svg/etc/icon-menu.svg';
	import BrandLogo from '#lib/components/ui/BrandLogo.svelte';
	import { scrollProgressFallback } from '../motion/attach.ts';

	let menuOpen = $state(false);
	let scrollY = $state(0);
	const isScrolled = $derived(scrollY > 24);
</script>

<svelte:window bind:scrollY onkeydown={(event) => event.key === 'Escape' && (menuOpen = false)} />

<header
	class={[
		'sticky top-0 z-50 border-b backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-200',
		isScrolled
			? 'border-slate-200/90 bg-white/95 shadow-[0_6px_20px_rgba(15,23,42,0.06)]'
			: 'border-slate-200/80 bg-white/85'
	]}
>
	<div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
		<a href="#top" aria-label="RELAY Beranda" class="shrink-0 rounded-md">
			<BrandLogo />
		</a>

		<div class="hidden items-center gap-4 md:flex">
			<a
				href="/login"
				class="rounded-full bg-relay-blue px-4 py-1.5 text-sm font-semibold text-white transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.97]"
			>
				Masuk
			</a>
		</div>

		<button
			type="button"
			class="inline-flex size-11 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-brand-slate transition-[background-color,transform] duration-150 hover:bg-slate-100 active:scale-95 md:hidden"
			aria-expanded={menuOpen}
			aria-controls="mobile-nav"
			aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
			onclick={() => (menuOpen = !menuOpen)}
		>
			<img
				src={menuOpen ? closeIcon : menuIcon}
				alt=""
				aria-hidden="true"
				width="20"
				height="20"
				class="size-5"
			/>
		</button>
	</div>

	<div
		aria-hidden="true"
		class="scroll-progress-bar pointer-events-none h-[2px] w-full bg-relay"
		{@attach scrollProgressFallback()}
	></div>

	{#if menuOpen}
		<nav
			id="mobile-nav"
			aria-label="Menu seluler"
			transition:fly={{ y: -8, duration: 180 }}
			class="border-t border-slate-200/80 bg-white px-4 py-4 md:hidden"
		>
			<a
				href="/login"
				class="flex min-h-11 w-full items-center justify-center rounded-full border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition-transform active:scale-[0.98]"
				onclick={() => (menuOpen = false)}
			>
				Masuk
			</a>
		</nav>
	{/if}
</header>
