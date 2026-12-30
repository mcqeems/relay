<script lang="ts">
	import avatarUser from '#lib/assets/svg/etc/avatar-user.svg';
	import { fillBarOnView, revealOnView } from '../../motion/attach.ts';
	import HandoffGateIcon from '../../svg/HandoffGateIcon.svelte';
	import HexMeshGraphic from '../../svg/HexMeshGraphic.svelte';
	import NodeMeshAccent from '../../svg/NodeMeshAccent.svelte';
	import SlaTimerIcon from '../../svg/SlaTimerIcon.svelte';

	const stakeholderNodes = [
		{ color: '#00c49f', checked: true, widthClass: 'w-full' },
		{ color: '#0ea5e9', checked: false, widthClass: 'w-4/5' },
		{ color: '#2563eb', checked: false, widthClass: 'w-full' },
		{ color: '#7c3aed', checked: false, widthClass: 'w-3/4' }
	] as const;

	const assigneeAvatars = [
		{ background: '#fde68a', silhouette: '#451a03' },
		{ background: '#bae6fd', silhouette: '#0c4a6e' },
		{ background: '#cbd5e1', silhouette: '#1e293b' }
	] as const;
</script>

<article
	class="relative flex flex-col overflow-clip rounded-2xl bg-linear-to-br from-[#101a30] via-[#0c1424] to-[#080d18] p-6 text-white shadow-[0_8px_26px_rgba(15,23,42,0.18)] lg:min-h-[296px]"
	{@attach revealOnView({ y: 26, x: 12, scale: 0.98, delay: 0.08, duration: 0.58, bounce: 0.08 })}
>
	<HexMeshGraphic
		variant={3}
		class="pointer-events-none absolute -top-6 -right-4 size-32 opacity-80"
	/>
	<NodeMeshAccent class="pointer-events-none absolute right-0 bottom-5 h-24 w-20 opacity-65" />

	<div class="relative z-10 flex flex-1 flex-col">
		<HandoffGateIcon theme="dark" class="size-[42px]" />
		<h3 class="mt-3.5 text-lg font-extrabold tracking-tight text-white sm:text-xl">
			2. The Handoff Bridge
		</h3>
		<p class="mt-1 text-sm text-slate-300">Handoff Brief, SLA &amp; peta pemangku kepentingan.</p>

		<div class="mt-auto grid grid-cols-[0.76fr_1.24fr] items-stretch gap-2.5 pt-5">
			<div
				class="flex flex-col rounded-xl border border-white/12 bg-slate-800/45 p-3 backdrop-blur-xs"
			>
				<p class="text-xs font-bold text-white">Stakeholder</p>
				<div
					class="relative mt-2.5 flex flex-1 flex-col justify-between gap-2"
					{@attach revealOnView({
						scale: 0.8,
						y: 0,
						delay: 0.22,
						staggerSelector: '.stakeholder-row',
						staggerDelay: 0.08,
						duration: 0.42,
						bounce: 0.12
					})}
				>
					<span
						aria-hidden="true"
						class="absolute top-2 bottom-2 left-[7px] w-[1.5px] bg-slate-600/80"
						{@attach fillBarOnView({ axis: 'y', delay: 0.2, duration: 0.65 })}
					></span>
					{#each stakeholderNodes as node (node.color)}
						<div class="stakeholder-row relative z-10 flex items-center gap-2">
							<span
								aria-hidden="true"
								class="inline-flex size-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-brand-ink"
								style:background-color={node.color}
							>
								{#if node.checked}✓{/if}
							</span>
							<span class={['h-[4px] rounded-full bg-slate-500/75', node.widthClass]}></span>
						</div>
					{/each}
				</div>
			</div>

			<div class="flex flex-col gap-2.5">
				<div
					class="flex items-center gap-2.5 rounded-xl border border-white/12 bg-slate-800/45 px-3 py-2.5 backdrop-blur-xs"
					{@attach revealOnView({ x: 10, y: 0, delay: 0.22, duration: 0.48, bounce: 0.08 })}
				>
					<SlaTimerIcon theme="dark" class="size-[30px]" />
					<div class="min-w-0">
						<p class="text-[13px] font-bold text-white tabular-nums">SLA: 24 Jam</p>
						<p class="truncate text-[10.5px] text-slate-300">Target respon 30 menit</p>
					</div>
				</div>

				<div
					class="flex flex-1 flex-col justify-center rounded-xl border border-white/12 bg-slate-800/45 px-3 py-2.5 backdrop-blur-xs"
					{@attach revealOnView({ x: 10, y: 0, delay: 0.3, duration: 0.48, bounce: 0.08 })}
				>
					<p class="text-[11px] font-bold text-white">Automated Team Assignment</p>
					<div class="mt-2 flex items-center gap-2.5">
						<span
							aria-hidden="true"
							class="flex shrink-0 -space-x-1.5"
							{@attach revealOnView({
								x: -8,
								y: 0,
								scale: 0.85,
								delay: 0.36,
								staggerSelector: '.assignee-dot',
								staggerDelay: 0.07,
								duration: 0.4,
								bounce: 0.14
							})}
						>
							{#each assigneeAvatars as avatar (avatar.background)}
								<span
									class="assignee-dot inline-flex size-6 items-end justify-center overflow-hidden rounded-full border-[1.5px] border-slate-900"
									style:background-color={avatar.background}
								>
									<span
										class="block size-5 mask-contain mask-center mask-no-repeat"
										style:background-color={avatar.silhouette}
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
