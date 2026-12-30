<script lang="ts">
	import BrandLogo from '#lib/components/ui/BrandLogo.svelte';
	import { footerColumns } from '../landingData.ts';
	import { revealOnView } from '../motion/attach.ts';
</script>

<footer class="border-t border-white/10 bg-brand-slate text-slate-300">
	<div class="mx-auto max-w-6xl px-4 py-14 sm:px-6">
		<div
			class="flex flex-col justify-between gap-10 md:flex-row"
			{@attach revealOnView({ y: 12, duration: 0.48, bounce: 0.04 })}
		>
			<div class="max-w-xs">
				<a href="#top" aria-label="RELAY Beranda" class="inline-block rounded-md">
					<BrandLogo variant="dark" />
				</a>
			</div>

			<nav
				aria-label="Footer"
				class="grid grid-cols-2 gap-8 sm:grid-cols-3 sm:gap-12"
				{@attach revealOnView({
					y: 12,
					delay: 0.06,
					staggerSelector: ':scope > div',
					staggerDelay: 0.07,
					duration: 0.46,
					bounce: 0.04
				})}
			>
				{#each footerColumns as column (column.heading)}
					<div>
						<h2 class="text-xs font-semibold tracking-wider text-white uppercase">
							{column.heading}
						</h2>
						<ul class="mt-3 space-y-2 text-sm text-slate-300">
							{#each column.links as link (link.label)}
								<li>
									<a href={link.href} class="rounded transition-colors hover:text-white">
										{link.label}
									</a>
								</li>
							{/each}
						</ul>
					</div>
				{/each}
			</nav>
		</div>

		<div class="mt-12 border-t border-white/10 pt-6 text-xs text-slate-400">
			© 2026 RELAY CRM — Revenue-to-Onboarding.
		</div>
	</div>
</footer>
