<script lang="ts">
	import { enhance } from '$app/forms';
	import { FloppyDiskIcon, TimerIcon } from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import { formatDateId } from '#lib/format.ts';
	import { toastActionResult } from '#lib/toast.ts';

	export type SlaPolicyRow = {
		id: number;
		name: string;
		handoffReviewHours: number;
		onboardingTargetDays: number;
		clientDueGraceDays: number;
		renewalWindowDays: number;
		inactivityHealthDays: number;
		updatedAt: string;
	} | null;

	let { policy }: { policy: SlaPolicyRow } = $props();

	let name = $state('Kebijakan SLA Standar');
	let handoffReviewHours = $state('24');
	let onboardingTargetDays = $state('14');
	let clientDueGraceDays = $state('0');
	let renewalWindowDays = $state('60');
	let inactivityHealthDays = $state('14');
	let submitting = $state(false);

	$effect(() => {
		if (policy) {
			name = policy.name;
			handoffReviewHours = String(policy.handoffReviewHours);
			onboardingTargetDays = String(policy.onboardingTargetDays);
			clientDueGraceDays = String(policy.clientDueGraceDays);
			renewalWindowDays = String(policy.renewalWindowDays);
			inactivityHealthDays = String(policy.inactivityHealthDays);
		}
	});
</script>

<Card class="p-6 shadow-sm sm:p-8">
	<div
		class="flex flex-col gap-3 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-center sm:justify-between"
	>
		<div class="flex items-start gap-3">
			<div
				class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700"
			>
				<TimerIcon class="size-5" aria-hidden="true" />
			</div>
			<div>
				<div class="flex flex-wrap items-center gap-2">
					<h2 class="text-lg font-extrabold text-brand-slate">Kebijakan SLA Aktif</h2>
					<Badge tone="green" dot>{policy ? 'Aktif' : 'Belum Dibuat'}</Badge>
				</div>
				<p class="mt-0.5 text-sm text-slate-600">
					Parameter ini langsung dipakai oleh mesin evaluasi otomatis, penjedaan SLA, Health Radar,
					dan generator renewal H-N.
				</p>
			</div>
		</div>
		{#if policy}
			<span class="shrink-0 text-xs text-slate-500">
				Diperbarui {formatDateId(policy.updatedAt)}
			</span>
		{/if}
	</div>

	<form
		method="post"
		action="?/updateSlaPolicy"
		class="mt-6 space-y-6"
		use:enhance={() => {
			submitting = true;
			return async ({ result, update }) => {
				submitting = false;
				toastActionResult(result, { errorFallback: 'Gagal menyimpan kebijakan SLA.' });
				await update({ reset: false });
			};
		}}
	>
		{#if policy}
			<input type="hidden" name="id" value={policy.id} />
		{/if}

		<div class="max-w-xl space-y-1.5">
			<Label for="sla-name">Nama Kebijakan</Label>
			<Input id="sla-name" name="name" bind:value={name} maxlength={120} required />
		</div>

		<div class="grid grid-cols-1 gap-5 md:grid-cols-2">
			<div class="space-y-1.5 rounded-xl border border-slate-200/80 bg-brand-surface/60 p-4">
				<Label for="sla-handoff">Batas Review Handoff (jam)</Label>
				<Input
					id="sla-handoff"
					name="handoffReviewHours"
					type="number"
					min={1}
					max={720}
					bind:value={handoffReviewHours}
					required
				/>
				<p class="text-xs leading-relaxed text-slate-500">
					Target waktu bagi Account Manager untuk meninjau brief setelah diajukan oleh Sales.
				</p>
			</div>

			<div class="space-y-1.5 rounded-xl border border-slate-200/80 bg-brand-surface/60 p-4">
				<Label for="sla-onboarding">Target Onboarding Default (hari)</Label>
				<Input
					id="sla-onboarding"
					name="onboardingTargetDays"
					type="number"
					min={1}
					max={365}
					bind:value={onboardingTargetDays}
					required
				/>
				<p class="text-xs leading-relaxed text-slate-500">
					Dipakai saat paket layanan tidak menetapkan target SLA khusus dan sebagai tolok ukur KPI.
				</p>
			</div>

			<div class="space-y-1.5 rounded-xl border border-slate-200/80 bg-brand-surface/60 p-4">
				<Label for="sla-grace">Masa Tenggang Tugas Klien (hari)</Label>
				<Input
					id="sla-grace"
					name="clientDueGraceDays"
					type="number"
					min={0}
					max={90}
					bind:value={clientDueGraceDays}
					required
				/>
				<p class="text-xs leading-relaxed text-slate-500">
					Jumlah hari toleransi setelah tenggat sebelum blocker dibuka dan SLA dijeda otomatis.
				</p>
			</div>

			<div class="space-y-1.5 rounded-xl border border-slate-200/80 bg-brand-surface/60 p-4">
				<Label for="sla-renewal">Jendela Auto-Renewal (hari)</Label>
				<Input
					id="sla-renewal"
					name="renewalWindowDays"
					type="number"
					min={1}
					max={365}
					bind:value={renewalWindowDays}
					required
				/>
				<p class="text-xs leading-relaxed text-slate-500">
					Berapa hari sebelum kontrak berakhir sistem otomatis membuat deal perpanjangan/ekspansi.
				</p>
			</div>

			<div
				class="space-y-1.5 rounded-xl border border-slate-200/80 bg-brand-surface/60 p-4 md:col-span-2"
			>
				<Label for="sla-inactivity">Batas Inaktivitas Health Radar (hari)</Label>
				<div class="max-w-xs">
					<Input
						id="sla-inactivity"
						name="inactivityHealthDays"
						type="number"
						min={1}
						max={365}
						bind:value={inactivityHealthDays}
						required
					/>
				</div>
				<p class="text-xs leading-relaxed text-slate-500">
					Akun tanpa touchpoint selama minimal durasi ini akan ditandai Waspada (kuning), atau Merah
					bila kontraknya juga segera berakhir dalam jendela auto-renewal.
				</p>
			</div>
		</div>

		<div class="flex justify-end border-t border-slate-200/80 pt-5">
			<Button type="submit" variant="primaryBlue" size="sm" disabled={submitting}>
				<FloppyDiskIcon class="size-4" weight="bold" aria-hidden="true" />
				<span>{submitting ? 'Menyimpan…' : 'Simpan Kebijakan SLA'}</span>
			</Button>
		</div>
	</form>
</Card>
