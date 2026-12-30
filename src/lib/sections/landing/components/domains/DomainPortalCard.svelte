<script lang="ts">
	import avatarDark from '#lib/assets/svg/etc/avatar-dark.svg';
	import documentIcon from '#lib/assets/svg/etc/icon-document.svg';
	import FoldedRibbonTab from '../FoldedRibbonTab.svelte';
	import { fillBarOnView, revealOnView } from '../../motion/attach.ts';
	import ClientPortalIcon from '../../svg/ClientPortalIcon.svelte';

	const portalDocuments = ['Logo & panduan merek', 'Akses akun iklan'] as const;
</script>

<article
	class="relative isolate mt-2 lg:mt-0 lg:min-h-[290px]"
	{@attach revealOnView({ y: 26, x: -12, scale: 0.98, duration: 0.58, bounce: 0.08 })}
>
	<FoldedRibbonTab size="sm" />
	<div
		class="flex h-full flex-col rounded-tl-none rounded-tr-2xl rounded-br-2xl rounded-bl-2xl border border-slate-200/90 bg-white p-6 pt-8 shadow-[0_6px_22px_rgba(15,23,42,0.06)]"
	>
		<ClientPortalIcon class="size-[42px]" />
		<h3 class="mt-3.5 text-lg font-extrabold tracking-tight text-brand-slate sm:text-xl">
			3. Onboarding &amp; Client Portal
		</h3>
		<p class="mt-1 text-sm text-slate-600">Portal Magic Link tanpa akun &amp; jeda SLA otomatis.</p>

		<div class="mt-auto pt-5">
			<div
				class="grid grid-cols-[0.82fr_1.18fr] overflow-hidden rounded-xl border border-slate-200/90"
			>
				<div class="flex flex-col items-center bg-slate-50/90 px-3 pt-3">
					<p class="text-center text-[11px] font-bold text-brand-slate">Magic Link Access</p>
					<div
						class="relative mt-5 flex w-full flex-1 flex-col items-center rounded-t-lg border border-b-0 border-slate-200/80 bg-white px-2.5 pt-5 pb-3"
						{@attach revealOnView({ y: 14, delay: 0.16, duration: 0.5, bounce: 0.08 })}
					>
						<span
							aria-hidden="true"
							class="absolute -top-4.5 inline-flex size-9 items-end justify-center overflow-hidden rounded-full border-2 border-white bg-slate-200 shadow-xs"
							{@attach revealOnView({
								scale: 0.72,
								y: 6,
								delay: 0.28,
								duration: 0.45,
								bounce: 0.14
							})}
						>
							<img
								src={avatarDark}
								alt=""
								aria-hidden="true"
								width="32"
								height="32"
								class="size-8"
							/>
						</span>
						<div class="h-1.5 w-3/5 rounded-full bg-slate-300/90"></div>
						<div class="mt-2 h-3 w-full rounded border border-slate-200 bg-slate-50/70"></div>
						<div class="mt-2 h-1.5 w-1/2 rounded-full bg-slate-200"></div>
					</div>
				</div>

				<div class="bg-white p-3.5">
					<p class="text-xs font-bold text-brand-slate tabular-nums">Langkah 3 dari 5</p>
					<div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
						<div
							class="h-full w-3/5 rounded-full bg-linear-to-r from-brand-indigo via-brand-blue to-brand-teal"
							{@attach fillBarOnView({ delay: 0.25, duration: 0.75 })}
						></div>
					</div>

					<p class="mt-3.5 text-xs font-bold text-brand-slate">Upload Documents</p>
					<ul
						class="mt-2 space-y-1.5 text-[11px] text-slate-600"
						{@attach revealOnView({
							y: 6,
							delay: 0.34,
							staggerSelector: 'li',
							staggerDelay: 0.08,
							duration: 0.42
						})}
					>
						{#each portalDocuments as documentLabel (documentLabel)}
							<li class="flex items-center gap-1.5">
								<img
									src={documentIcon}
									alt=""
									aria-hidden="true"
									width="14"
									height="14"
									class="size-3.5 shrink-0"
								/>
								<span class="truncate">{documentLabel}</span>
							</li>
						{/each}
					</ul>
				</div>
			</div>
		</div>
	</div>
</article>
