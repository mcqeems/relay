<script lang="ts">
	import closeIcon from '#lib/assets/svg/etc/icon-close.svg';
	import menuIcon from '#lib/assets/svg/etc/icon-menu.svg';
	import BrandLogo from '#lib/components/ui/BrandLogo.svelte';

	let menuOpen = $state(false);
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (menuOpen = false)} />

<header class="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
	<div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
		<a href="#top" aria-label="RELAY Beranda" class="shrink-0 rounded-md">
			<BrandLogo />
		</a>

		<nav aria-label="Utama" class="hidden md:block">
			<ul class="flex items-center gap-7 text-sm font-medium text-slate-600"></ul>
		</nav>

		<div class="hidden items-center gap-4 md:flex">
			<a
				href="/login"
				class="rounded-full bg-relay-blue px-2.5 py-1.5 text-sm font-semibold text-white transition-colors hover:text-gray-200"
			>
				Masuk
			</a>
		</div>

		<button
			type="button"
			class="inline-flex size-11 items-center justify-center rounded-lg border border-slate-200 text-brand-slate transition-colors hover:bg-slate-100 md:hidden"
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

	{#if menuOpen}
		<nav
			id="mobile-nav"
			aria-label="Menu seluler"
			class="border-t border-slate-200/80 bg-white px-4 py-4 md:hidden"
		>
			<div class="mt-3 flex items-center gap-3 border-t border-slate-100 pt-3">
				<a
					href="/login"
					class="flex min-h-11 flex-1 items-center justify-center rounded-full border border-slate-200 px-4 text-sm font-semibold text-slate-700"
					onclick={() => (menuOpen = false)}
				>
					Masuk
				</a>
			</div>
		</nav>
	{/if}
</header>
