<script lang="ts">
	import stageCube3 from '#lib/assets/svg/auxiliary/hex-mesh/hex-mesh-3.svg';
	import handoffGateDarkIcon from '#lib/assets/svg/icons/dark/handoff-gate-dark.svg';
	import slaTimerDarkIcon from '#lib/assets/svg/icons/dark/sla-timer-dark.svg';
	import clientPortalIcon from '#lib/assets/svg/icons/light/client-portal.svg';
	import dealPipelineIcon from '#lib/assets/svg/icons/light/deal-pipeline.svg';
	import expansionEngineIcon from '#lib/assets/svg/icons/light/expansion-engine.svg';
	import healthIndicatorIcon from '#lib/assets/svg/icons/light/health-indicator.svg';
	import FoldedRibbonTab from '#lib/components/ui/FoldedRibbonTab.svelte';

	const stakeholderNodes = [
		{ color: '#00c49f', checked: true, width: 'w-full' },
		{ color: '#0ea5e9', checked: false, width: 'w-4/5' },
		{ color: '#2563eb', checked: false, width: 'w-full' },
		{ color: '#7c3aed', checked: false, width: 'w-3/4' }
	] as const;

	const assignAvatars = [
		{ bg: '#fde68a', hair: '#451a03' },
		{ bg: '#bae6fd', hair: '#0c4a6e' },
		{ bg: '#cbd5e1', hair: '#1e293b' }
	] as const;

	const portalDocs = ['Logo & panduan merek', 'Akses akun iklan'] as const;

	const healthLegend = [
		{ label: 'Hijau', color: 'bg-brand-teal' },
		{ label: 'Kuning', color: 'bg-amber-400' },
		{ label: 'Merah', color: 'bg-rose-500' }
	] as const;

	const radarRings = [1, 0.72, 0.45] as const;
	const radarVertices = [
		[40, 8],
		[67.7, 24],
		[67.7, 56],
		[40, 72],
		[12.3, 56],
		[12.3, 24]
	] as const;
</script>

<section id="domain" class="relative scroll-mt-20 overflow-x-clip py-20 lg:py-24">
	<!-- Subtle diagonal sheen matching reference background -->

	<div class="relative mx-auto max-w-6xl px-4 sm:px-6">
		<div class="max-w-2xl">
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
			<!-- Row 1: ~1.55fr / 1fr -->
			<div class="grid grid-cols-1 gap-6 lg:grid-cols-[1.55fr_1fr]">
				<!-- Card 1: Pipeline & Deal Engine -->
				<article
					class="accent-top-bar flex flex-col rounded-2xl border border-slate-200/90 bg-white p-6 pt-8 shadow-[0_6px_22px_rgba(15,23,42,0.06)] lg:min-h-[296px]"
				>
					<img
						src={dealPipelineIcon}
						alt=""
						aria-hidden="true"
						width="42"
						height="42"
						loading="lazy"
						decoding="async"
						class="size-[42px]"
					/>
					<h3 class="mt-3.5 text-lg font-extrabold tracking-tight text-brand-slate sm:text-xl">
						1. Pipeline &amp; Deal Engine
					</h3>
					<p class="mt-1 text-sm text-slate-600">
						Gerbang syarat otomatis sebelum deal berpindah tahap.
					</p>

					<div class="mt-auto grid grid-cols-1 items-stretch gap-3 pt-5 sm:grid-cols-[1.52fr_1fr]">
						<!-- Mini Kanban Pipeline Flow -->
						<div class="rounded-xl border border-slate-200/90 bg-slate-50/75 p-3">
							<div
								class="grid grid-cols-[0.86fr_0.96fr_1.18fr] gap-1 text-[9.5px] font-bold sm:text-[10.5px]"
							>
								<div
									class="truncate bg-slate-200/80 py-1 pr-3 pl-2 text-brand-slate [clip-path:polygon(0_0,calc(100%-7px)_0,100%_50%,calc(100%-7px)_100%,0_100%)]"
								>
									Proposal
								</div>
								<div
									class="truncate bg-slate-200/80 py-1 pr-3 pl-3 text-brand-slate [clip-path:polygon(0_0,calc(100%-7px)_0,100%_50%,calc(100%-7px)_100%,0_100%,7px_50%)]"
								>
									Negosiasi
								</div>
								<div
									class="flex items-center gap-1 truncate rounded-r bg-emerald-100/90 py-1 pr-1.5 pl-2.5 text-emerald-900 [clip-path:polygon(0_0,100%_0,100%_100%,0_100%,7px_50%)]"
								>
									<span
										aria-hidden="true"
										class="inline-flex size-3 shrink-0 items-center justify-center rounded-full bg-brand-teal text-[8px] font-bold text-white"
									>
										✓
									</span>
									<span class="truncate">Closed-Won</span>
								</div>
							</div>

							<div class="relative mt-2.5 grid grid-cols-3 gap-3">
								<!-- Branching connector SVG overlay -->
								<svg
									aria-hidden="true"
									viewBox="0 0 300 96"
									preserveAspectRatio="none"
									class="pointer-events-none absolute inset-0 size-full text-slate-400"
									fill="none"
									stroke="currentColor"
									stroke-width="1.4"
								>
									<path d="M90 20h18" />
									<path d="M104 17l4 3-4 3" />
									<path d="M96 20v44q0 6 6 6h6" />
									<path d="M104 67l4 3-4 3" />
									<path d="M192 20h18" />
									<path d="M206 17l4 3-4 3" />
									<path d="M192 70h4q6 0 6-6V26q0-6 6-6h2" />
								</svg>

								<!-- Col 1 card -->
								<div class="relative z-10">
									<div
										class="rounded-md border border-l-[3px] border-slate-200 border-l-brand-blue bg-white p-1.5 shadow-2xs"
									>
										<div class="h-1.5 w-4/5 rounded bg-slate-300"></div>
										<div class="mt-1 flex items-end justify-between gap-1">
											<div class="flex-1 space-y-1">
												<div class="h-1 w-full rounded bg-slate-200"></div>
												<div class="h-1 w-2/3 rounded bg-slate-200"></div>
											</div>
											<span
												aria-hidden="true"
												class="inline-flex size-4 shrink-0 items-end justify-center overflow-hidden rounded-full bg-slate-200"
											>
												<svg viewBox="0 0 12 12" class="size-3.5 text-slate-600">
													<circle cx="6" cy="4" r="2" fill="currentColor" />
													<path d="M2 11c.6-2 2-3 4-3s3.4 1 4 3Z" fill="currentColor" />
												</svg>
											</span>
										</div>
									</div>
								</div>

								<!-- Col 2 stacked cards -->
								<div class="relative z-10 space-y-2.5">
									{#each ['#cbd5e1', '#e2e8f0'] as avatarBg, idx (idx)}
										<div
											class="rounded-md border border-l-[3px] border-slate-200 border-l-brand-blue bg-white p-1.5 shadow-2xs"
										>
											<div class="h-1.5 w-4/5 rounded bg-slate-300"></div>
											<div class="mt-1 flex items-end justify-between gap-1">
												<div class="flex-1 space-y-1">
													<div class="h-1 w-full rounded bg-slate-200"></div>
													<div class="h-1 w-3/5 rounded bg-slate-200"></div>
												</div>
												<span
													aria-hidden="true"
													class="inline-flex size-4 shrink-0 items-end justify-center overflow-hidden rounded-full"
													style="background-color: {avatarBg}"
												>
													<svg viewBox="0 0 12 12" class="size-3.5 text-slate-700">
														<circle cx="6" cy="4" r="2" fill="currentColor" />
														<path d="M2 11c.6-2 2-3 4-3s3.4 1 4 3Z" fill="currentColor" />
													</svg>
												</span>
											</div>
										</div>
									{/each}
								</div>

								<!-- Col 3 Won card -->
								<div class="relative z-10">
									<div
										class="rounded-md border border-l-[3px] border-brand-teal border-l-brand-teal bg-white p-1.5 shadow-2xs"
									>
										<div class="h-1.5 w-4/5 rounded bg-slate-300"></div>
										<div class="mt-1 flex items-end justify-between gap-1">
											<div class="flex-1 space-y-1">
												<div class="h-1 w-full rounded bg-slate-200"></div>
												<div class="h-1 w-2/3 rounded bg-slate-200"></div>
											</div>
											<span
												aria-hidden="true"
												class="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-teal text-[9px] font-bold text-white"
											>
												✓
											</span>
										</div>
									</div>
								</div>
							</div>
						</div>

						<!-- Automated Gate Box -->
						<div
							class="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-3.5"
						>
							<div>
								<p class="text-xs font-bold text-brand-slate">Automated Gate</p>
								<ul class="mt-2.5 space-y-2 text-[11px] text-slate-600">
									<li class="flex items-center gap-2">
										<span
											aria-hidden="true"
											class="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-teal text-[9px] font-bold text-white"
										>
											✓
										</span>
										<span>Penawaran terverifikasi</span>
									</li>
									<li class="flex items-center gap-2">
										<span
											aria-hidden="true"
											class="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-teal text-[9px] font-bold text-white"
										>
											✓
										</span>
										<span>Syarat tahap lengkap</span>
									</li>
								</ul>
							</div>

							<div class="mt-3 flex items-center gap-2 border-t border-slate-100 pt-2.5">
								<span
									aria-hidden="true"
									class="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-teal text-[10px] font-bold text-white"
								>
									✓
								</span>
								<span class="text-xs font-bold text-brand-slate">Status Terkunci</span>
							</div>
						</div>
					</div>
				</article>

				<!-- Card 2: The Handoff Bridge (Dark) -->
				<article
					class="relative flex flex-col overflow-clip rounded-2xl bg-linear-to-br from-[#101a30] via-[#0c1424] to-[#080d18] p-6 text-white shadow-[0_8px_26px_rgba(15,23,42,0.18)] lg:min-h-[296px]"
				>
					<img
						src={stageCube3}
						alt=""
						aria-hidden="true"
						width="128"
						height="128"
						class="pointer-events-none absolute -top-6 -right-4 size-32 opacity-80"
					/>
					<!-- Subtle lower-right glowing node mesh -->
					<svg
						aria-hidden="true"
						viewBox="0 0 90 100"
						class="pointer-events-none absolute right-0 bottom-5 h-24 w-20 opacity-65"
					>
						<g stroke="#38bdf8" stroke-opacity="0.45" stroke-width="1">
							<line x1="18" y1="22" x2="54" y2="12" />
							<line x1="54" y1="12" x2="72" y2="48" />
							<line x1="72" y1="48" x2="50" y2="82" />
							<line x1="50" y1="82" x2="18" y2="66" />
							<line x1="18" y1="66" x2="36" y2="48" />
							<line x1="36" y1="48" x2="54" y2="12" />
							<line x1="36" y1="48" x2="72" y2="48" />
							<line x1="36" y1="48" x2="50" y2="82" />
						</g>
						<circle cx="54" cy="12" r="4.5" fill="#0ea5e9" />
						<circle cx="36" cy="48" r="6" fill="#3b82f6" />
						<circle cx="72" cy="48" r="4" fill="#8b5cf6" />
						<circle cx="50" cy="82" r="4.5" fill="#00c49f" />
					</svg>

					<div class="relative z-10 flex flex-1 flex-col">
						<img
							src={handoffGateDarkIcon}
							alt=""
							aria-hidden="true"
							width="42"
							height="42"
							loading="lazy"
							decoding="async"
							class="size-[42px]"
						/>
						<h3 class="mt-3.5 text-lg font-extrabold tracking-tight text-white sm:text-xl">
							2. The Handoff Bridge
						</h3>
						<p class="mt-1 text-sm text-slate-300">
							Handoff Brief, SLA &amp; peta pemangku kepentingan.
						</p>

						<!-- Asymmetric 2-col: tall Stakeholder timeline left, SLA + Assignment stacked right -->
						<div class="mt-auto grid grid-cols-[0.76fr_1.24fr] items-stretch gap-2.5 pt-5">
							<div
								class="flex flex-col rounded-xl border border-white/12 bg-slate-800/45 p-3 backdrop-blur-xs"
							>
								<p class="text-xs font-bold text-white">Stakeholder</p>
								<div class="relative mt-2.5 flex flex-1 flex-col justify-between gap-2">
									<span
										aria-hidden="true"
										class="absolute top-2 bottom-2 left-[7px] w-[1.5px] bg-slate-600/80"
									></span>
									{#each stakeholderNodes as node, idx (idx)}
										<div class="relative z-10 flex items-center gap-2">
											<span
												aria-hidden="true"
												class="inline-flex size-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-brand-ink"
												style="background-color: {node.color}"
											>
												{#if node.checked}✓{/if}
											</span>
											<span class="h-[4px] rounded-full bg-slate-500/75 {node.width}"></span>
										</div>
									{/each}
								</div>
							</div>

							<div class="flex flex-col gap-2.5">
								<div
									class="flex items-center gap-2.5 rounded-xl border border-white/12 bg-slate-800/45 px-3 py-2.5 backdrop-blur-xs"
								>
									<img
										src={slaTimerDarkIcon}
										alt=""
										aria-hidden="true"
										width="30"
										height="30"
										loading="lazy"
										decoding="async"
										class="size-[30px] shrink-0"
									/>
									<div class="min-w-0">
										<p class="text-[13px] font-bold text-white tabular-nums">SLA: 24 Jam</p>
										<p class="truncate text-[10.5px] text-slate-300">Target respon 30 menit</p>
									</div>
								</div>

								<div
									class="flex flex-1 flex-col justify-center rounded-xl border border-white/12 bg-slate-800/45 px-3 py-2.5 backdrop-blur-xs"
								>
									<p class="text-[11px] font-bold text-white">Automated Team Assignment</p>
									<div class="mt-2 flex items-center gap-2.5">
										<span aria-hidden="true" class="flex shrink-0 -space-x-1.5">
											{#each assignAvatars as av, idx (idx)}
												<span
													class="inline-flex size-6 items-end justify-center overflow-hidden rounded-full border-[1.5px] border-slate-900"
													style="background-color: {av.bg}"
												>
													<svg viewBox="0 0 16 16" class="size-5">
														<circle cx="8" cy="5.5" r="2.6" fill={av.hair} />
														<path d="M3 14.5c.7-2.6 2.6-4 5-4s4.3 1.4 5 4Z" fill={av.hair} />
													</svg>
												</span>
											{/each}
										</span>
										<div class="flex-1 space-y-1.5">
											<div class="h-[4px] w-full rounded-full bg-slate-500/80"></div>
											<div class="h-[4px] w-3/5 rounded-full bg-slate-600/80"></div>
										</div>
									</div>
								</div>
							</div>
						</div>
					</div>
				</article>
			</div>

			<!-- Row 2: 1fr / ~1.55fr (white tops flush; Card 3 ribbon peeks above-left) -->
			<div class="grid grid-cols-1 gap-x-6 gap-y-7 lg:grid-cols-[1fr_1.55fr]">
				<!-- Card 3: Onboarding & Client Portal -->
				<article class="relative isolate mt-2 lg:mt-0 lg:min-h-[290px]">
					<FoldedRibbonTab size="sm" />
					<div
						class="flex h-full flex-col rounded-tl-none rounded-tr-2xl rounded-br-2xl rounded-bl-2xl border border-slate-200/90 bg-white p-6 pt-8 shadow-[0_6px_22px_rgba(15,23,42,0.06)]"
					>
						<img
							src={clientPortalIcon}
							alt=""
							aria-hidden="true"
							width="42"
							height="42"
							loading="lazy"
							decoding="async"
							class="size-[42px]"
						/>
						<h3 class="mt-3.5 text-lg font-extrabold tracking-tight text-brand-slate sm:text-xl">
							3. Onboarding &amp; Client Portal
						</h3>
						<p class="mt-1 text-sm text-slate-600">
							Portal Magic Link tanpa akun &amp; jeda SLA otomatis.
						</p>

						<!-- Split 2-column Magic Link + Progress preview -->
						<div class="mt-auto pt-5">
							<div
								class="grid grid-cols-[0.82fr_1.18fr] overflow-hidden rounded-xl border border-slate-200/90"
							>
								<div class="flex flex-col items-center bg-slate-50/90 px-3 pt-3">
									<p class="text-center text-[11px] font-bold text-brand-slate">
										Magic Link Access
									</p>
									<div
										class="relative mt-5 flex w-full flex-1 flex-col items-center rounded-t-lg border border-b-0 border-slate-200/80 bg-white px-2.5 pt-5 pb-3"
									>
										<span
											aria-hidden="true"
											class="absolute -top-4.5 inline-flex size-9 items-end justify-center overflow-hidden rounded-full border-2 border-white bg-slate-200 shadow-xs"
										>
											<svg viewBox="0 0 24 24" class="size-8">
												<circle cx="12" cy="8.5" r="4" fill="#334155" />
												<path d="M4.5 21.5c1-4 4-6.2 7.5-6.2s6.5 2.2 7.5 6.2Z" fill="#1e293b" />
											</svg>
										</span>
										<div class="h-1.5 w-3/5 rounded-full bg-slate-300/90"></div>
										<div
											class="mt-2 h-3 w-full rounded border border-slate-200 bg-slate-50/70"
										></div>
										<div class="mt-2 h-1.5 w-1/2 rounded-full bg-slate-200"></div>
									</div>
								</div>

								<div class="bg-white p-3.5">
									<p class="text-xs font-bold text-brand-slate tabular-nums">Langkah 3 dari 5</p>
									<div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
										<div
											class="h-full w-3/5 rounded-full bg-linear-to-r from-brand-indigo via-brand-blue to-brand-teal"
										></div>
									</div>

									<p class="mt-3.5 text-xs font-bold text-brand-slate">Upload Documents</p>
									<ul class="mt-2 space-y-1.5 text-[11px] text-slate-600">
										{#each portalDocs as doc (doc)}
											<li class="flex items-center gap-1.5">
												<svg
													aria-hidden="true"
													viewBox="0 0 16 16"
													class="size-3.5 shrink-0 text-slate-400"
													fill="currentColor"
												>
													<path d="M4 1.5h5.2L12.5 4.8v9.7H4v-13Zm4.8 1.2v2.6h2.6L8.8 2.7Z" />
												</svg>
												<span class="truncate">{doc}</span>
											</li>
										{/each}
									</ul>
								</div>
							</div>
						</div>
					</div>
				</article>

				<!-- Card 4: Account Health & Expansion -->
				<article
					class="relative flex flex-col overflow-clip rounded-2xl border border-slate-200/90 bg-white p-6 pt-8 shadow-[0_6px_22px_rgba(15,23,42,0.06)] lg:min-h-[290px]"
				>
					<div class="flex items-center gap-3">
						<img
							src={healthIndicatorIcon}
							alt=""
							aria-hidden="true"
							width="42"
							height="42"
							loading="lazy"
							decoding="async"
							class="size-[42px]"
						/>
						<img
							src={expansionEngineIcon}
							alt=""
							aria-hidden="true"
							width="42"
							height="42"
							loading="lazy"
							decoding="async"
							class="size-[42px]"
						/>
					</div>
					<h3 class="mt-3.5 text-lg font-extrabold tracking-tight text-brand-slate sm:text-xl">
						4. Account Health &amp; Expansion
					</h3>
					<p class="mt-1 text-sm text-slate-600">
						Peluang perpanjangan otomatis H-60 sebelum kontrak berakhir.
					</p>

					<div
						class="relative z-10 mt-auto grid grid-cols-1 items-stretch gap-3.5 pt-5 pb-12 sm:grid-cols-[0.88fr_1.12fr] sm:pr-28 sm:pb-0"
					>
						<!-- Health Indicator radar box -->
						<div class="flex flex-col rounded-xl border border-slate-200/90 bg-white p-3.5">
							<p class="text-xs font-bold text-brand-slate">Health Indicator</p>
							<div class="mt-2 flex flex-1 items-center justify-center gap-4">
								<svg aria-hidden="true" viewBox="0 0 80 80" class="size-[74px] shrink-0">
									{#each radarRings as scale (scale)}
										<polygon
											points={radarVertices
												.map(([x, y]) => `${40 + (x - 40) * scale},${40 + (y - 40) * scale}`)
												.join(' ')}
											fill="none"
											stroke="#cbd5e1"
											stroke-width="1"
										/>
									{/each}
									{#each radarVertices as [x, y], idx (idx)}
										<line x1="40" y1="40" x2={x} y2={y} stroke="#e2e8f0" stroke-width="0.9" />
									{/each}
									<polygon
										points="40,14 62,27 61,51 40,66 19,50 28,31"
										fill="#00c49f"
										fill-opacity="0.24"
										stroke="#00a887"
										stroke-width="1.8"
										stroke-linejoin="round"
									/>
								</svg>
								<ul class="space-y-1.5 text-xs font-medium text-slate-700">
									{#each healthLegend as item (item.label)}
										<li class="flex items-center gap-2">
											<span class="size-2.5 rounded-full {item.color}"></span>
											<span>{item.label}</span>
										</li>
									{/each}
								</ul>
							</div>
						</div>

						<!-- Stacked Health Score + Expansion tiles -->
						<div class="flex flex-col justify-between gap-2.5">
							<div
								class="flex flex-1 items-center gap-3 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5"
							>
								<span
									aria-hidden="true"
									class="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-teal text-sm font-bold text-white"
								>
									✓
								</span>
								<div class="min-w-0">
									<p class="text-[13px] font-bold text-brand-slate tabular-nums">
										Health Score: 96% (Sehat)
									</p>
									<p class="mt-0.5 text-[11px] text-slate-600">Kontrak aktif · risiko rendah</p>
								</div>
							</div>

							<div
								class="flex flex-1 items-center gap-3 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5"
							>
								<svg aria-hidden="true" viewBox="0 0 32 32" class="size-8 shrink-0" fill="none">
									<rect
										x="5"
										y="4"
										width="17"
										height="22"
										rx="3"
										stroke="#4f46e5"
										stroke-width="1.8"
										fill="#eef2ff"
									/>
									<path
										d="M9.5 10.5h8M9.5 14.5h6M9.5 18.5h4"
										stroke="#6366f1"
										stroke-width="1.6"
										stroke-linecap="round"
									/>
									<circle
										cx="22.5"
										cy="22.5"
										r="5.5"
										fill="#1e56ff"
										stroke="#ffffff"
										stroke-width="1.5"
									/>
									<path
										d="M20.2 22.6 21.8 24.2 25 21"
										stroke="#ffffff"
										stroke-width="1.7"
										stroke-linecap="round"
										stroke-linejoin="round"
									/>
								</svg>
								<div class="min-w-0">
									<p class="text-[13px] font-bold text-brand-slate tabular-nums">
										Peluang Ekspansi: +Rp 120jt
									</p>
									<p class="mt-0.5 text-[11px] text-slate-600">Otomatis masuk pipeline H-60</p>
								</div>
							</div>
						</div>
					</div>

					<!-- Rounded 45-degree chamfered stepped corner (purple -> blue -> cyan -> teal) -->
					<svg
						aria-hidden="true"
						viewBox="0 0 88 81"
						class="pointer-events-none absolute right-0 bottom-0 h-[106px] w-[116px]"
					>
						<defs>
							<linearGradient id="dom-step-grad" x1="5%" y1="98%" x2="95%" y2="5%">
								<stop offset="0%" stop-color="#6c28fe" />
								<stop offset="38%" stop-color="#1e56ff" />
								<stop offset="72%" stop-color="#00b4db" />
								<stop offset="100%" stop-color="#00c49f" />
							</linearGradient>
						</defs>
						<path
							d="M0 81 10 70q3-3 8-3h17q6 0 6-6V44q0-6 6-6h19q6 0 6-6V18q0-3 2-5L88 0v81Z"
							fill="url(#dom-step-grad)"
						/>
					</svg>
				</article>
			</div>
		</div>
	</div>
</section>
