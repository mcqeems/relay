<script lang="ts">
	import DomainHandoffCard from './domains/DomainHandoffCard.svelte';
	import DomainHealthCard from './domains/DomainHealthCard.svelte';
	import DomainPipelineCard from './domains/DomainPipelineCard.svelte';
	import DomainPortalCard from './domains/DomainPortalCard.svelte';
	import { revealOnView } from '../motion/attach.ts';
</script>

<section id="domain" class="relative scroll-mt-20 overflow-x-clip py-20 lg:py-24">
	<div class="relative mx-auto max-w-6xl px-4 sm:px-6">
		<div
			class="max-w-2xl"
			{@attach revealOnView({
				y: 16,
				staggerSelector: ':scope > *',
				staggerDelay: 0.07,
				duration: 0.5,
				bounce: 0.06
			})}
		>
			<p
				class="inline-flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-brand-blue uppercase"
			>
				<span>EMPAT DOMAIN TERPADU</span>
			</p>
			<h2
				class="mt-2.5 text-3xl leading-[1.08] font-extrabold tracking-tight text-brand-slate sm:text-4xl lg:text-[2.6rem]"
			>
				Empat Domain Terpadu<br />Satu Siklus Klien
			</h2>
			<p class="mt-3 text-base text-slate-600">
				Satu platform terintegrasi dari penawaran hingga perpanjangan kontrak.
			</p>
		</div>

		<div class="mt-10 space-y-6">
			<div class="grid grid-cols-1 gap-6 lg:grid-cols-[1.55fr_1fr]">
				<DomainPipelineCard />
				<DomainHandoffCard />
			</div>

			<div class="grid grid-cols-1 gap-x-6 gap-y-7 lg:grid-cols-[1fr_1.55fr]">
				<DomainPortalCard />
				<DomainHealthCard />
			</div>
		</div>
	</div>
</section>
