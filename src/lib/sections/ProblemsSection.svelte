<script lang="ts">
	import slaTimerIcon from '#lib/assets/svg/icons/light/sla-timer.svg';
	import FoldedRibbonTab from '#lib/components/ui/FoldedRibbonTab.svelte';

	const chatLines = ['w-full', 'w-[88%]', 'w-[95%]', 'w-[50%]'] as const;

	const waveformBars = [
		4, 7, 12, 18, 24, 15, 9, 6, 11, 16, 8, 5, 10, 14, 20, 13, 7, 9, 15, 11, 6, 13, 19, 12, 17, 9, 7,
		11, 15, 8, 5
	] as const;

	const dotIndices = [0, 1, 2, 3, 4, 5, 6] as const;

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
					<svg
						aria-hidden="true"
						viewBox="0 0 100 100"
						class="pointer-events-none absolute top-[14px] right-[18px] z-10 size-[104px]"
					>
						<defs>
							<linearGradient id="prob-dot-grad" x1="0%" y1="0%" x2="100%" y2="0%">
								<stop offset="0%" stop-color="#94a3b8" />
								<stop offset="55%" stop-color="#38bdf8" />
								<stop offset="100%" stop-color="#6c28fe" />
							</linearGradient>
						</defs>
						{#each dotIndices as row (row)}
							{#each dotIndices as col (col)}
								<circle
									cx={6 + col * 14.5}
									cy={6 + row * 14.5}
									r="2.4"
									fill={row < 2 ? '#ffffff' : 'url(#prob-dot-grad)'}
									fill-opacity={row < 2 ? 0.5 : Math.max(0.18, 0.52 - (row - 2) * 0.08)}
								/>
							{/each}
						{/each}
					</svg>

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
									<svg viewBox="0 0 24 24" class="size-7 text-slate-500">
										<circle cx="12" cy="8.5" r="4" fill="currentColor" />
										<path d="M4.5 21.5c1-4.2 4-6.5 7.5-6.5s6.5 2.3 7.5 6.5Z" fill="#334155" />
									</svg>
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
										<svg viewBox="0 0 20 20" class="size-4 text-white">
											{#each [5, 11, 15, 9, 5] as barH, idx (idx)}
												<rect
													x={2.5 + idx * 3.4}
													y={(20 - barH) / 2}
													width="2"
													height={barH}
													rx="1"
													fill="currentColor"
												/>
											{/each}
										</svg>
									</span>
									<svg aria-hidden="true" viewBox="0 0 155 28" class="h-7 flex-1">
										{#each waveformBars as barH, idx (idx)}
											<rect
												x={idx * 5}
												y={(28 - barH) / 2}
												width="2.4"
												height={barH}
												rx="1.2"
												fill={idx < 8 ? '#2b7de9' : idx < 10 ? '#60a5fa' : '#cbd5e1'}
											/>
										{/each}
									</svg>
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
							<svg aria-hidden="true" viewBox="0 0 18 18" class="size-[18px] shrink-0" fill="none">
								<path
									d="M14.5 9.5V13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2h5.5"
									stroke="#10b981"
									stroke-width="1.6"
									stroke-linecap="round"
									fill="#ecfdf5"
								/>
								<path
									d="M6.2 9.2 8.7 11.7 15.2 4.8"
									stroke="#10b981"
									stroke-width="1.8"
									stroke-linecap="round"
									stroke-linejoin="round"
								/>
							</svg>
							<span>Logo &amp; panduan merek</span>
						</div>
						<div class="flex items-center gap-2.5 font-medium text-slate-700">
							<svg aria-hidden="true" viewBox="0 0 18 18" class="size-[18px] shrink-0" fill="none">
								<path
									d="M14.5 9.5V13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2h5.5"
									stroke="#ef4444"
									stroke-width="1.6"
									stroke-linecap="round"
									fill="#fef2f2"
								/>
								<path
									d="M6.2 9.2 8.7 11.7 15.2 4.8"
									stroke="#ef4444"
									stroke-width="1.8"
									stroke-linecap="round"
									stroke-linejoin="round"
								/>
							</svg>
							<span>Akses akun iklan</span>
						</div>
					</div>

					<!-- 45-degree chamfered rounded stepped corner -->
					<svg
						aria-hidden="true"
						viewBox="0 0 135 95"
						class="pointer-events-none absolute right-0 bottom-0 h-[108px] w-[154px]"
					>
						<defs>
							<linearGradient id="prob-step-grad" x1="28%" y1="18%" x2="96%" y2="96%">
								<stop offset="0%" stop-color="#00c49f" />
								<stop offset="35%" stop-color="#0ea5e9" />
								<stop offset="72%" stop-color="#2563eb" />
								<stop offset="100%" stop-color="#6c28fe" />
							</linearGradient>
						</defs>
						<path
							d="M0 95 22 73Q26 69 32 69h32q2.5 0 2.5-2.5V30q0-7 7-7h37.5L135 0v95Z"
							fill="url(#prob-step-grad)"
						/>
					</svg>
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
						<svg aria-hidden="true" viewBox="0 0 185 84" class="h-[84px] w-full overflow-visible">
							<defs>
								<linearGradient id="prob-churn-fill" x1="0%" y1="15%" x2="0%" y2="100%">
									<stop offset="0%" stop-color="#ef4444" stop-opacity="0.24" />
									<stop offset="100%" stop-color="#ef4444" stop-opacity="0" />
								</linearGradient>
							</defs>
							<!-- Vertical-fade area fill -->
							<path
								d="M4 18C32 18 46 38 66 47c16 7 28-10 46-4 17 5 33 21 51 28v8H4Z"
								fill="url(#prob-churn-fill)"
							/>
							<!-- L-shaped light gray axes -->
							<path d="M4 6v73h172" fill="none" stroke="#cbd5e1" stroke-width="1.5" />
							<!-- Declining trend line -->
							<path
								d="M4 18C32 18 46 38 66 47c16 7 28-10 46-4 17 5 33 21 50 27"
								fill="none"
								stroke="#e5534b"
								stroke-width="2.5"
								stroke-linecap="round"
							/>
							<!-- Arrowhead -->
							<polygon points="156,76 168,72 162,62" fill="#e5534b" />
							<!-- Rounded coral warning triangle -->
							<path
								d="M148 10.5c1.1-2 3.9-2 5 0l10.8 19.2c1.1 1.9-.3 4.3-2.5 4.3h-21.6c-2.2 0-3.6-2.4-2.5-4.3Z"
								fill="#e5534b"
							/>
							<rect x="149.4" y="18.2" width="2.2" height="7.6" rx="1.1" fill="#ffffff" />
							<circle cx="150.5" cy="29.3" r="1.3" fill="#ffffff" />
						</svg>
					</div>

					<!-- Asymmetric triple 45-degree diagonal slashes -->
					<svg
						aria-hidden="true"
						viewBox="0 0 140 140"
						class="pointer-events-none absolute right-0 bottom-0 size-[156px]"
					>
						<defs>
							<linearGradient id="prob-slash-main" x1="100%" y1="0%" x2="0%" y2="100%">
								<stop offset="0%" stop-color="#00c49f" />
								<stop offset="32%" stop-color="#0ea5e9" />
								<stop offset="68%" stop-color="#2563eb" />
								<stop offset="100%" stop-color="#6c28fe" />
							</linearGradient>
							<linearGradient id="prob-slash-top" x1="100%" y1="0%" x2="0%" y2="100%">
								<stop offset="0%" stop-color="#b9cbe0" stop-opacity="0.85" />
								<stop offset="100%" stop-color="#e2e8f0" stop-opacity="0.55" />
							</linearGradient>
							<linearGradient id="prob-slash-bot" x1="100%" y1="0%" x2="0%" y2="100%">
								<stop offset="0%" stop-color="#4a9de0" stop-opacity="0.85" />
								<stop offset="100%" stop-color="#8ab4f8" stop-opacity="0.65" />
							</linearGradient>
						</defs>
						<polygon points="22,82 82,22 82,40 22,100" fill="url(#prob-slash-top)" />
						<polygon points="0,140 48,140 140,48 140,0" fill="url(#prob-slash-main)" />
						<polygon points="82,140 82,122 110,94 128,94" fill="url(#prob-slash-bot)" />
					</svg>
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
														<svg viewBox="0 0 16 16" class="size-4">
															<circle cx="8" cy="5.5" r="2.6" fill={row.skin} />
															<path
																d="M3 14.5c.7-2.8 2.6-4.2 5-4.2s4.3 1.4 5 4.2Z"
																fill={row.skin}
															/>
														</svg>
													</span>
													<span class="h-[5px] rounded-full bg-slate-200/90 {row.bar}"></span>
												</div>
											{/each}
										</div>
									</div>

									<!-- Broken crossed arrows icon -->
									<svg
										aria-hidden="true"
										viewBox="0 0 24 24"
										class="size-6 shrink-0 self-center text-slate-400"
										fill="none"
										stroke="currentColor"
										stroke-width="1.8"
										stroke-linecap="round"
										stroke-linejoin="round"
									>
										<path d="M5 5l14 14" />
										<path d="M19 5l-5 5" />
										<path d="M10 14l-5 5" />
										<path d="M15 5h4v4" />
										<path d="M5 15v4h4" />
									</svg>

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
											<svg
												aria-hidden="true"
												viewBox="0 0 16 18"
												class="pointer-events-none absolute bottom-[34px] left-[50%] h-4 w-3.5 text-slate-400"
												fill="none"
												stroke="currentColor"
												stroke-width="1.5"
											>
												<path d="M2 1 11 17" />
											</svg>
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
