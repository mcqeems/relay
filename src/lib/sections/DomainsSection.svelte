<script lang="ts">
	import stageCube3 from '#lib/assets/svg/auxiliary/hex-mesh/hex-mesh-3.svg';
	import avatarDark from '#lib/assets/svg/etc/avatar-dark.svg';
	import avatarUser from '#lib/assets/svg/etc/avatar-user.svg';
	import chartHealthRadar from '#lib/assets/svg/etc/chart-health-radar.svg';
	import cornerSteppedPurple from '#lib/assets/svg/etc/corner-stepped-purple.svg';
	import contractCheckIcon from '#lib/assets/svg/etc/icon-contract-check.svg';
	import documentIcon from '#lib/assets/svg/etc/icon-document.svg';
	import nodeMeshAccent from '#lib/assets/svg/etc/node-mesh-accent.svg';
	import pipelineConnectors from '#lib/assets/svg/etc/pipeline-connectors.svg';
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
								<img
									src={pipelineConnectors}
									alt=""
									aria-hidden="true"
									class="pointer-events-none absolute inset-0 size-full"
								/>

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
												<span
													class="block size-3.5 bg-slate-600 mask-contain mask-center mask-no-repeat"
													style:mask-image={`url("${avatarUser}")`}
												></span>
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
													<span
														class="block size-3.5 bg-slate-700 mask-contain mask-center mask-no-repeat"
														style:mask-image={`url("${avatarUser}")`}
													></span>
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
					<img
						src={nodeMeshAccent}
						alt=""
						aria-hidden="true"
						width="80"
						height="96"
						class="pointer-events-none absolute right-0 bottom-5 h-24 w-20 opacity-65"
					/>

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
													<span
														class="block size-5 mask-contain mask-center mask-no-repeat"
														style:background-color={av.hair}
														style:mask-image={`url("${avatarUser}")`}
													></span>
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
												<img
													src={documentIcon}
													alt=""
													aria-hidden="true"
													width="14"
													height="14"
													class="size-3.5 shrink-0"
												/>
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
								<img
									src={chartHealthRadar}
									alt=""
									aria-hidden="true"
									width="74"
									height="74"
									class="size-[74px] shrink-0"
								/>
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
								<img
									src={contractCheckIcon}
									alt=""
									aria-hidden="true"
									width="32"
									height="32"
									class="size-8 shrink-0"
								/>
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
					<img
						src={cornerSteppedPurple}
						alt=""
						aria-hidden="true"
						width="116"
						height="106"
						class="pointer-events-none absolute right-0 bottom-0 h-[106px] w-[116px]"
					/>
				</article>
			</div>
		</div>
	</div>
</section>
