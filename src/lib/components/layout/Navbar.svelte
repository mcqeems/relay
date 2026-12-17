<script lang="ts">
	import BrandLogo from '#lib/components/ui/BrandLogo.svelte';
	import { navLinks } from '#lib/data/landing.ts';

	let menuOpen = $state(false);
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (menuOpen = false)} />

<header class="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
	<a
		href="#main-content"
		class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-brand-slate focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
	>
		Lewati ke konten utama
	</a>

	<div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
		<a href="#top" aria-label="RELAY Beranda" class="shrink-0 rounded-md">
			<BrandLogo />
		</a>

		<nav aria-label="Utama" class="hidden md:block">
			<ul class="flex items-center gap-7 text-sm font-medium text-slate-600">
				{#each navLinks as item (item.href)}
					<li>
						<a
							href={item.href}
							class="rounded-md px-1 py-1.5 transition-colors hover:text-brand-slate"
						>
							{item.label}
						</a>
					</li>
				{/each}
			</ul>
		</nav>

		<div class="hidden items-center gap-4 md:flex">
			<a
				href="#cta"
				class="rounded-md px-2.5 py-1.5 text-sm font-semibold text-slate-700 transition-colors hover:text-brand-slate"
			>
				Masuk
			</a>
			<a
				href="#cta"
				class="rounded-full bg-relay px-5 py-2 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
			>
				Coba Demo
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
			{#if menuOpen}
				<svg
					aria-hidden="true"
					viewBox="0 0 24 24"
					class="size-5"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
				>
					<path stroke-linecap="round" d="M6 6l12 12M18 6L6 18" />
				</svg>
			{:else}
				<svg
					aria-hidden="true"
					viewBox="0 0 24 24"
					class="size-5"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
				>
					<path stroke-linecap="round" d="M4 7h16M4 12h16M4 17h16" />
				</svg>
			{/if}
		</button>
	</div>

	{#if menuOpen}
		<nav
			id="mobile-nav"
			aria-label="Menu seluler"
			class="border-t border-slate-200/80 bg-white px-4 py-4 md:hidden"
		>
			<ul class="flex flex-col gap-1 text-sm font-medium text-slate-700">
				{#each navLinks as item (item.href)}
					<li>
						<a
							href={item.href}
							class="flex min-h-11 items-center rounded-lg px-3 hover:bg-slate-100 hover:text-brand-slate"
							onclick={() => (menuOpen = false)}
						>
							{item.label}
						</a>
					</li>
				{/each}
			</ul>
			<div class="mt-3 flex items-center gap-3 border-t border-slate-100 pt-3">
				<a
					href="#cta"
					class="flex min-h-11 flex-1 items-center justify-center rounded-full border border-slate-200 px-4 text-sm font-semibold text-slate-700"
					onclick={() => (menuOpen = false)}
				>
					Masuk
				</a>
				<a
					href="#cta"
					class="flex min-h-11 flex-1 items-center justify-center rounded-full bg-relay px-4 text-sm font-semibold text-white"
					onclick={() => (menuOpen = false)}
				>
					Coba Demo
				</a>
			</div>
		</nav>
	{/if}
</header>
