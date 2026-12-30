<script lang="ts">
	import avatarSlate from '#lib/assets/svg/etc/avatar-slate.svg';
	import avatarUser from '#lib/assets/svg/etc/avatar-user.svg';
	import boardLinkLine from '#lib/assets/svg/etc/board-link-line.svg';
	import cornerDiagonalSlashes from '#lib/assets/svg/etc/corner-diagonal-slashes.svg';
	import cornerSteppedTeal from '#lib/assets/svg/etc/corner-stepped-teal.svg';
	import FoldedRibbonTab from './FoldedRibbonTab.svelte';
	import { fillBarOnView, revealOnView, svgViewportPause } from '../motion/attach.ts';
	import BrokenArrowsIcon from '../svg/BrokenArrowsIcon.svelte';
	import CheckBoxIcon from '../svg/CheckBoxIcon.svelte';
	import ChurnDeclineChart from '../svg/ChurnDeclineChart.svelte';
	import DotMatrixGrid from '../svg/DotMatrixGrid.svelte';
	import IconVoiceBars from '../svg/IconVoiceBars.svelte';
	import SlaTimerIcon from '../svg/SlaTimerIcon.svelte';
	import VoiceWaveform from '../svg/VoiceWaveform.svelte';

	const chatLines = ['w-full', 'w-[88%]', 'w-[95%]', 'w-[50%]'] as const;

	const onboardingCheckItems = [
		{ kind: 'timer', label: '+14 Hari Tanpa Kickoff', strong: true },
		{ kind: 'green', label: 'Logo & panduan merek', strong: false },
		{ kind: 'red', label: 'Akses akun iklan', strong: false }
	] as const;

	const crmRows = [
		{ background: '#22d3ee', silhouette: '#0f766e', barClass: 'w-[70%]' },
		{ background: '#fde68a', silhouette: '#78350f', barClass: 'w-[84%]' },
		{ background: '#c4b5fd', silhouette: '#5b21b6', barClass: 'w-[56%]' }
	] as const;

	const boardColumns = [
		{ headerClass: 'bg-brand-indigo', lines: ['w-full', 'w-3/4'] },
		{ headerClass: 'bg-brand-blue', lines: ['w-full', 'w-4/5'] }
	] as const;
</script>

<section id="masalah" class="scroll-mt-20 overflow-x-clip py-20 lg:py-24">
	<div class="mx-auto max-w-6xl px-4 sm:px-6">
		<div
			class="mx-auto max-w-2xl text-center"
			{@attach revealOnView({
				y: 16,
				staggerSelector: ':scope > *',
				staggerDelay: 0.07,
				duration: 0.5,
				bounce: 0.06
			})}
		>
			<span
				class="inline-block rounded-full bg-relay px-4 py-1 text-[11px] font-bold tracking-[0.12em] text-white uppercase"
			>
				MASALAH SERAH TERIMA
			</span>
			<h2 class="mt-4 text-3xl font-extrabold tracking-tight text-brand-slate sm:text-4xl">
				4 Masalah Setelah Deal Closed-Won
			</h2>
			<p class="mt-3 text-base text-slate-600">
				Titik buta yang sering terjadi saat transisi dari sales ke tim delivery.
			</p>
		</div>

		<div class="mt-12 space-y-6">
			<div class="grid grid-cols-1 gap-6 lg:grid-cols-[1.75fr_1fr]">
				<article
					class="relative flex flex-col overflow-clip rounded-2xl border border-slate-200/90 bg-white shadow-[0_6px_22px_rgba(15,23,42,0.06)] lg:min-h-[230px]"
					{@attach revealOnView({ y: 24, x: -12, scale: 0.98, duration: 0.58, bounce: 0.08 })}
				>
					<div aria-hidden="true" class="h-[46px] w-full shrink-0 bg-relay"></div>
					<DotMatrixGrid
						class="pointer-events-none absolute top-[14px] right-[18px] z-10 size-[104px]"
					/>

					<div
						class="relative z-10 grid flex-1 grid-cols-1 items-center gap-6 px-6 py-5 sm:grid-cols-[0.88fr_1.12fr] sm:px-7"
					>
						<div>
							<h3 class="text-xl leading-snug font-extrabold tracking-tight text-brand-slate">
								Konteks Hilang saat<br />Serah Terima
							</h3>
							<p class="mt-2 max-w-[26ch] text-sm leading-relaxed text-slate-600">
								Janji sales tercecer di chat &amp; catatan panggilan.
							</p>
						</div>

						<div class="relative mx-auto w-full max-w-[310px] py-1">
							<div
								class="flex w-[74%] items-start gap-2.5 rounded-xl border border-slate-200/90 bg-white p-3 shadow-[0_6px_16px_rgba(15,23,42,0.07)]"
								{@attach revealOnView({ x: -14, y: 8, delay: 0.12, duration: 0.5, bounce: 0.08 })}
							>
								<span
									aria-hidden="true"
									class="inline-flex size-8 shrink-0 items-end justify-center overflow-hidden rounded-full bg-slate-200"
								>
									<img
										src={avatarSlate}
										alt=""
										aria-hidden="true"
										width="32"
										height="32"
										class="size-7"
									/>
								</span>
								<div class="flex-1 space-y-1.5 rounded-lg bg-slate-100/90 px-2.5 py-2.5">
									{#each chatLines as widthClass, index (widthClass)}
										<div
											class={['h-[5px] rounded-full bg-slate-300/80', widthClass]}
											{@attach fillBarOnView({ delay: 0.2 + index * 0.07, duration: 0.5 })}
										></div>
									{/each}
								</div>
							</div>

							<div
								class="relative z-20 -mt-7 ml-auto w-[74%] rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-[0_12px_26px_rgba(15,23,42,0.12)]"
								{@attach revealOnView({
									x: 16,
									y: 12,
									scale: 0.96,
									delay: 0.24,
									duration: 0.54,
									bounce: 0.1
								})}
							>
								<div class="flex items-center gap-2.5">
									<span
										aria-hidden="true"
										class="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-[#2b7de9] to-[#1d5fd6]"
									>
										<IconVoiceBars class="size-4" />
									</span>
									<VoiceWaveform class="h-7 min-w-0 flex-1 object-contain" />
								</div>
							</div>
						</div>
					</div>
				</article>

				<article
					class="relative overflow-clip rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_6px_22px_rgba(15,23,42,0.06)] sm:p-7 lg:min-h-[230px]"
					{@attach revealOnView({
						y: 24,
						x: 12,
						scale: 0.98,
						delay: 0.09,
						duration: 0.58,
						bounce: 0.08
					})}
				>
					<h3 class="text-xl leading-snug font-extrabold tracking-tight text-brand-slate">
						Onboarding Tersendat
					</h3>
					<p class="mt-2 max-w-[28ch] text-sm leading-relaxed text-slate-600">
						Klien menunggu kickoff &amp; daftar aset tidak jelas.
					</p>

					<div
						class="relative z-10 mt-5 space-y-2.5 pr-24 text-[13px]"
						{@attach revealOnView({
							x: -10,
							y: 6,
							delay: 0.2,
							staggerSelector: ':scope > div',
							staggerDelay: 0.09,
							duration: 0.46,
							bounce: 0.08
						})}
					>
						{#each onboardingCheckItems as checkItem (checkItem.label)}
							<div
								class={[
									'flex items-center gap-2.5',
									checkItem.strong ? 'text-brand-slate' : 'font-medium text-slate-700'
								]}
							>
								{#if checkItem.kind === 'timer'}
									<SlaTimerIcon theme="light" class="size-[18px]" />
								{:else}
									<CheckBoxIcon tone={checkItem.kind} class="size-[18px]" />
								{/if}
								<span class={[checkItem.strong && 'font-bold tabular-nums']}>
									{checkItem.label}
								</span>
							</div>
						{/each}
					</div>

					<img
						src={cornerSteppedTeal}
						alt=""
						aria-hidden="true"
						width="154"
						height="108"
						class="pointer-events-none absolute right-0 bottom-0 h-[108px] w-[154px]"
						{@attach revealOnView({ x: 24, y: 24, delay: 0.16, duration: 0.62, bounce: 0.05 })}
					/>
				</article>
			</div>

			<div class="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.75fr]">
				<article
					class="relative overflow-clip rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_6px_22px_rgba(15,23,42,0.06)] sm:p-7 lg:min-h-[232px]"
					{@attach revealOnView({ y: 24, x: -12, scale: 0.98, duration: 0.58, bounce: 0.08 })}
				>
					<h3 class="text-xl leading-snug font-extrabold tracking-tight text-brand-slate">
						Risiko Churn Tak Terlihat
					</h3>
					<p class="mt-2 max-w-[26ch] text-sm leading-relaxed text-slate-600">
						Kesehatan klien &amp; tanggal kontrak tidak terpantau.
					</p>

					<div class="relative z-10 mt-5 max-w-[196px]">
						<ChurnDeclineChart loop={false} class="h-[84px] w-full" />
					</div>

					<img
						src={cornerDiagonalSlashes}
						alt=""
						aria-hidden="true"
						width="156"
						height="156"
						class="pointer-events-none absolute right-0 bottom-0 size-[156px]"
						{@attach revealOnView({ x: 26, y: 26, delay: 0.14, duration: 0.6, bounce: 0.05 })}
					/>
				</article>

				<article
					class="pt-[14px] lg:min-h-[232px] lg:pt-[17px] lg:pl-[15.5px]"
					{@attach revealOnView({
						y: 24,
						x: 12,
						scale: 0.98,
						delay: 0.09,
						duration: 0.58,
						bounce: 0.08
					})}
				>
					<div class="relative isolate h-full">
						<FoldedRibbonTab size="md" />
						<div
							class="flex h-full items-center rounded-tl-none rounded-tr-2xl rounded-br-2xl rounded-bl-2xl border border-slate-200/90 bg-white px-6 py-6 pt-10 shadow-[0_6px_22px_rgba(15,23,42,0.06)] sm:px-8 sm:pt-10"
						>
							<div class="grid w-full grid-cols-1 items-center gap-6 sm:grid-cols-[0.82fr_1.18fr]">
								<div>
									<h3 class="text-xl leading-snug font-extrabold tracking-tight text-brand-slate">
										Alat Kerja<br />Terpecah-Pecah
									</h3>
									<p class="mt-2 max-w-[24ch] text-sm leading-relaxed text-slate-600">
										Data sales &amp; papan proyek delivery terpisah.
									</p>
								</div>

								<div class="flex items-stretch gap-3">
									<div
										class="flex-1 rounded-xl border border-slate-200/90 bg-slate-50/75 p-3 shadow-[0_6px_16px_rgba(15,23,42,0.06)]"
										{@attach revealOnView({ x: -12, delay: 0.18, duration: 0.5, bounce: 0.08 })}
									>
										<p class="font-display text-xs font-bold text-brand-slate">CRM</p>
										<div
											class="mt-2 divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200/80 bg-white"
											{@attach revealOnView({
												x: -6,
												y: 0,
												delay: 0.28,
												staggerSelector: ':scope > div',
												staggerDelay: 0.07,
												duration: 0.42
											})}
										>
											{#each crmRows as row (row.background)}
												<div class="flex items-center gap-2 px-2 py-1.5">
													<span
														aria-hidden="true"
														class="inline-flex size-5 shrink-0 items-end justify-center overflow-hidden rounded-full"
														style:background-color={row.background}
													>
														<span
															class="block size-4 mask-contain mask-center mask-no-repeat"
															style:background-color={row.silhouette}
															style:mask-image={`url("${avatarUser}")`}
														></span>
													</span>
													<span class={['h-[5px] rounded-full bg-slate-200/90', row.barClass]}
													></span>
												</div>
											{/each}
										</div>
									</div>

									<BrokenArrowsIcon class="size-6 shrink-0 self-center" />

									<div
										class="flex flex-1 flex-col rounded-xl border border-slate-200/90 bg-slate-50/75 p-3 shadow-[0_6px_16px_rgba(15,23,42,0.06)]"
										{@attach revealOnView({ x: 12, delay: 0.22, duration: 0.5, bounce: 0.08 })}
									>
										<p class="font-display text-xs font-bold text-brand-slate">Project Board</p>
										<div class="relative mt-2 grid flex-1 grid-cols-3 gap-1.5">
											{#each boardColumns as column (column.headerClass)}
												<div
													class="h-full overflow-hidden rounded-md border border-slate-200/70 bg-white"
												>
													<div class={['h-2.5', column.headerClass]}></div>
													<div class="space-y-1.5 p-1.5">
														{#each column.lines as widthClass (widthClass)}
															<div class={['h-1.5 rounded bg-slate-200', widthClass]}></div>
														{/each}
													</div>
												</div>
											{/each}
											<div
												class="flex h-full flex-col overflow-hidden rounded-md border border-slate-200/70 bg-white"
											>
												<div class="h-2.5 bg-brand-teal"></div>
												<div class="mt-auto p-1.5">
													<div class="h-2 w-full rounded-sm bg-brand-teal"></div>
												</div>
											</div>

											<img
												src={boardLinkLine}
												alt=""
												aria-hidden="true"
												width="14"
												height="16"
												class="pointer-events-none absolute bottom-[34px] left-[50%] h-4 w-3.5"
											/>
											<span
												aria-hidden="true"
												class="svg-motion dragged-task-bar absolute bottom-[28px] left-[48%] h-2.5 w-[38%] rounded-sm bg-brand-indigo shadow-xs"
												{@attach svgViewportPause(true)}
											></span>
										</div>
									</div>
								</div>
							</div>
						</div>
					</div>
				</article>
			</div>
		</div>
	</div>
</section>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.dragged-task-bar {
			animation: task-tug 3.4s ease-in-out var(--svg-iter) both;
			animation-play-state: var(--svg-play);
		}
	}

	@keyframes task-tug {
		0%,
		100% {
			transform: translate3d(0, 0, 0);
		}
		50% {
			transform: translate3d(3px, -2px, 0);
		}
	}
</style>
