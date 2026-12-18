<script lang="ts">
	import avatarSlate from '#lib/assets/svg/etc/avatar-slate.svg';
	import avatarUser from '#lib/assets/svg/etc/avatar-user.svg';
	import boardLinkLine from '#lib/assets/svg/etc/board-link-line.svg';
	import chartChurnDecline from '#lib/assets/svg/etc/chart-churn-decline.svg';
	import cornerDiagonalSlashes from '#lib/assets/svg/etc/corner-diagonal-slashes.svg';
	import cornerSteppedTeal from '#lib/assets/svg/etc/corner-stepped-teal.svg';
	import dotMatrixGrid from '#lib/assets/svg/etc/dot-matrix-grid.svg';
	import brokenArrowsIcon from '#lib/assets/svg/etc/icon-broken-arrows.svg';
	import checkBoxGreenIcon from '#lib/assets/svg/etc/icon-check-box-green.svg';
	import checkBoxRedIcon from '#lib/assets/svg/etc/icon-check-box-red.svg';
	import voiceBarsIcon from '#lib/assets/svg/etc/icon-voice-bars.svg';
	import voiceWaveform from '#lib/assets/svg/etc/voice-waveform.svg';
	import slaTimerIcon from '#lib/assets/svg/icons/light/sla-timer.svg';
	import FoldedRibbonTab from '#lib/components/ui/FoldedRibbonTab.svelte';

	const chatLines = ['w-full', 'w-[88%]', 'w-[95%]', 'w-[50%]'] as const;

	const crmRows = [
		{ bg: '#22d3ee', skin: '#0f766e', bar: 'w-[70%]' },
		{ bg: '#fde68a', skin: '#78350f', bar: 'w-[84%]' },
		{ bg: '#c4b5fd', skin: '#5b21b6', bar: 'w-[56%]' }
	] as const;
</script>

<section id="masalah" class="scroll-mt-20 overflow-x-clip py-20 lg:py-24">
	<div class="mx-auto max-w-6xl px-4 sm:px-6">
		<div class="mx-auto max-w-2xl text-center">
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
			<!-- Row 1: ~62.5% / ~35.1% -->
			<div class="grid grid-cols-1 gap-6 lg:grid-cols-[1.75fr_1fr]">
				<!-- Card 1: Konteks Hilang saat Serah Terima -->
				<article
					class="relative flex flex-col overflow-clip rounded-2xl border border-slate-200/90 bg-white shadow-[0_6px_22px_rgba(15,23,42,0.06)] lg:min-h-[230px]"
				>
					<div aria-hidden="true" class="h-[46px] w-full shrink-0 bg-relay"></div>

					<!-- Overlapping 7x7 dot-matrix grid straddling the gradient header bar -->
					<img
						src={dotMatrixGrid}
						alt=""
						aria-hidden="true"
						width="104"
						height="104"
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
							<!-- Back-left chat bubble card -->
							<div
								class="flex w-[74%] items-start gap-2.5 rounded-xl border border-slate-200/90 bg-white p-3 shadow-[0_6px_16px_rgba(15,23,42,0.07)]"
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
									{#each chatLines as width (width)}
										<div class="h-[5px] rounded-full bg-slate-300/80 {width}"></div>
									{/each}
								</div>
							</div>

							<!-- Front-right voice note card -->
							<div
								class="relative z-20 -mt-7 ml-auto w-[74%] rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-[0_12px_26px_rgba(15,23,42,0.12)]"
							>
								<div class="flex items-center gap-2.5">
									<span
										aria-hidden="true"
										class="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-[#2b7de9] to-[#1d5fd6]"
									>
										<img
											src={voiceBarsIcon}
											alt=""
											aria-hidden="true"
											width="16"
											height="16"
											class="size-4"
										/>
									</span>
									<img
										src={voiceWaveform}
										alt=""
										aria-hidden="true"
										width="155"
										height="28"
										class="h-7 min-w-0 flex-1 object-contain"
									/>
								</div>
								<p class="mt-1.5 text-[11.5px] leading-[1.35] font-medium text-brand-slate">
									Janji laporan tiap Jumat<br />tercecer di luar sistem
								</p>
							</div>
						</div>
					</div>
				</article>

				<!-- Card 2: Onboarding Tersendat -->
				<article
					class="relative overflow-clip rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_6px_22px_rgba(15,23,42,0.06)] sm:p-7 lg:min-h-[230px]"
				>
					<h3 class="text-xl leading-snug font-extrabold tracking-tight text-brand-slate">
						Onboarding Tersendat
					</h3>
					<p class="mt-2 max-w-[28ch] text-sm leading-relaxed text-slate-600">
						Klien menunggu kickoff &amp; daftar aset tidak jelas.
					</p>

					<div class="relative z-10 mt-5 space-y-2.5 pr-24 text-[13px]">
						<div class="flex items-center gap-2.5 text-brand-slate">
							<img
								src={slaTimerIcon}
								alt=""
								aria-hidden="true"
								width="19"
								height="19"
								loading="lazy"
								decoding="async"
								class="size-[19px] shrink-0"
							/>
							<span class="font-bold tabular-nums">+14 Hari Tanpa Kickoff</span>
						</div>
						<div class="flex items-center gap-2.5 font-medium text-slate-700">
							<img
								src={checkBoxGreenIcon}
								alt=""
								aria-hidden="true"
								width="18"
								height="18"
								class="size-[18px] shrink-0"
							/>
							<span>Logo &amp; panduan merek</span>
						</div>
						<div class="flex items-center gap-2.5 font-medium text-slate-700">
							<img
								src={checkBoxRedIcon}
								alt=""
								aria-hidden="true"
								width="18"
								height="18"
								class="size-[18px] shrink-0"
							/>
							<span>Akses akun iklan</span>
						</div>
					</div>

					<!-- 45-degree chamfered rounded stepped corner -->
					<img
						src={cornerSteppedTeal}
						alt=""
						aria-hidden="true"
						width="154"
						height="108"
						class="pointer-events-none absolute right-0 bottom-0 h-[108px] w-[154px]"
					/>
				</article>
			</div>

			<!-- Row 2: ~35.1% / ~62.5% (Card 4 ribbon top aligns flush with Card 3 top edge) -->
			<div class="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.75fr]">
				<!-- Card 3: Risiko Churn Tak Terlihat -->
				<article
					class="relative overflow-clip rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_6px_22px_rgba(15,23,42,0.06)] sm:p-7 lg:min-h-[232px]"
				>
					<h3 class="text-xl leading-snug font-extrabold tracking-tight text-brand-slate">
						Risiko Churn Tak Terlihat
					</h3>
					<p class="mt-2 max-w-[26ch] text-sm leading-relaxed text-slate-600">
						Kesehatan klien &amp; tanggal kontrak tidak terpantau.
					</p>

					<!-- L-axis declining churn chart with arrowhead & triangle warning -->
					<div class="relative z-10 mt-5 max-w-[196px]">
						<img
							src={chartChurnDecline}
							alt=""
							aria-hidden="true"
							width="185"
							height="84"
							class="h-[84px] w-full object-contain"
						/>
					</div>

					<!-- Asymmetric triple 45-degree diagonal slashes -->
					<img
						src={cornerDiagonalSlashes}
						alt=""
						aria-hidden="true"
						width="156"
						height="156"
						class="pointer-events-none absolute right-0 bottom-0 size-[156px]"
					/>
				</article>

				<!-- Card 4: Alat Kerja Terpecah-Pecah -->
				<article class="pt-[14px] lg:min-h-[232px] lg:pt-[17px] lg:pl-[15.5px]">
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
									<!-- CRM mini-card -->
									<div
										class="flex-1 rounded-xl border border-slate-200/90 bg-slate-50/75 p-3 shadow-[0_6px_16px_rgba(15,23,42,0.06)]"
									>
										<p class="font-display text-xs font-bold text-brand-slate">CRM</p>
										<div
											class="mt-2 divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200/80 bg-white"
										>
											{#each crmRows as row, idx (idx)}
												<div class="flex items-center gap-2 px-2 py-1.5">
													<span
														aria-hidden="true"
														class="inline-flex size-5 shrink-0 items-end justify-center overflow-hidden rounded-full"
														style="background-color: {row.bg}"
													>
														<span
															class="block size-4 mask-contain mask-center mask-no-repeat"
															style:background-color={row.skin}
															style:mask-image={`url("${avatarUser}")`}
														></span>
													</span>
													<span class="h-[5px] rounded-full bg-slate-200/90 {row.bar}"></span>
												</div>
											{/each}
										</div>
									</div>

									<!-- Broken crossed arrows icon -->
									<img
										src={brokenArrowsIcon}
										alt=""
										aria-hidden="true"
										width="24"
										height="24"
										class="size-6 shrink-0 self-center"
									/>

									<!-- Project Board mini-card -->
									<div
										class="flex flex-1 flex-col rounded-xl border border-slate-200/90 bg-slate-50/75 p-3 shadow-[0_6px_16px_rgba(15,23,42,0.06)]"
									>
										<p class="font-display text-xs font-bold text-brand-slate">Project Board</p>
										<div class="relative mt-2 grid flex-1 grid-cols-3 gap-1.5">
											<div
												class="h-full overflow-hidden rounded-md border border-slate-200/70 bg-white"
											>
												<div class="h-2.5 bg-brand-indigo"></div>
												<div class="space-y-1.5 p-1.5">
													<div class="h-1.5 w-full rounded bg-slate-200"></div>
													<div class="h-1.5 w-3/4 rounded bg-slate-200"></div>
												</div>
											</div>
											<div
												class="h-full overflow-hidden rounded-md border border-slate-200/70 bg-white"
											>
												<div class="h-2.5 bg-brand-blue"></div>
												<div class="space-y-1.5 p-1.5">
													<div class="h-1.5 w-full rounded bg-slate-200"></div>
													<div class="h-1.5 w-4/5 rounded bg-slate-200"></div>
												</div>
											</div>
											<div
												class="flex h-full flex-col overflow-hidden rounded-md border border-slate-200/70 bg-white"
											>
												<div class="h-2.5 bg-brand-teal"></div>
												<div class="mt-auto p-1.5">
													<div class="h-2 w-full rounded-sm bg-brand-teal"></div>
												</div>
											</div>

											<!-- Spanning purple connector pill & link line -->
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
												class="absolute bottom-[28px] left-[48%] h-2.5 w-[38%] rounded-sm bg-brand-indigo shadow-xs"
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
