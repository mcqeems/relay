<script lang="ts">
	import type { Snippet } from 'svelte';
	import meshNetwork from '#lib/assets/images/mesh-network.webp';
	import BrandLogo from '#lib/components/ui/BrandLogo.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Separator from '#lib/components/ui/Separator.svelte';

	let {
		eyebrow,
		title,
		subtitle,
		children,
		footer
	}: {
		eyebrow: string;
		title: string;
		subtitle: string;
		children: Snippet;
		footer: Snippet;
	} = $props();
</script>

<main
	class="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-brand-surface px-4 py-12 sm:px-6"
>
	<img
		src={meshNetwork}
		alt=""
		aria-hidden="true"
		loading="eager"
		class="pointer-events-none absolute top-1/2 left-1/2 w-[760px] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-20"
	/>

	<div class="relative z-10 flex w-full max-w-[440px] flex-col items-center">
		<a href="/" aria-label="RELAY Beranda" class="mb-7 rounded-md">
			<BrandLogo />
		</a>

		<Card accent class="w-full p-6 pt-9 sm:p-8 sm:pt-10">
			<div class="mb-6">
				<span
					class="accent-skew-banner inline-block bg-relay px-3.5 py-1 text-[10px] font-bold tracking-[0.12em] text-white uppercase"
				>
					{eyebrow}
				</span>
				<h1 class="mt-3 text-2xl font-extrabold tracking-tight text-brand-slate sm:text-[1.75rem]">
					{title}
				</h1>
				<p class="mt-1.5 text-sm leading-relaxed text-slate-600">
					{subtitle}
				</p>
			</div>

			{@render children()}

			<Separator decorative class="my-6" />

			<div class="text-center text-sm text-slate-600">
				{@render footer()}
			</div>
		</Card>
	</div>
</main>
