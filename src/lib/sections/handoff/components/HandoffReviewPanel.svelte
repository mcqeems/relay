<script lang="ts">
	import { enhance } from '$app/forms';
	import { ArrowCounterClockwiseIcon, CheckCircleIcon } from 'phosphor-svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import Textarea from '#lib/components/ui/Textarea.svelte';
	import { enhanceWithToast } from '#lib/shared/forms.ts';
	import { roleLabels } from '#lib/shared/labels.ts';
	import { notify } from '#lib/shared/toast.ts';
	import type { HandoffAccountManager, HandoffQueueItem } from '../types.ts';

	let {
		item,
		accountManagers,
		currentUserId
	}: {
		item: HandoffQueueItem;
		accountManagers: HandoffAccountManager[];
		currentUserId: string;
	} = $props();

	const accountManagerItems = $derived<SelectItem[]>(
		accountManagers.map((manager) => ({
			value: manager.id,
			label: `${manager.name} · ${roleLabels[manager.role]}`
		}))
	);

	const defaultAccountManagerId = $derived(
		accountManagers.some((manager) => manager.id === currentUserId)
			? currentUserId
			: (accountManagers[0]?.id ?? '')
	);

	let accountManagerId = $derived.by(() => {
		void item.dealId;
		return defaultAccountManagerId;
	});
	let clarificationReason = $derived.by(() => {
		void item.dealId;
		return '';
	});
	let approving = $state(false);
	let requestingClarification = $state(false);
</script>

<section
	aria-label="Panel review Account Manager"
	class="space-y-4 rounded-2xl border border-blue-200/90 bg-blue-50/40 p-4 sm:p-5"
>
	<div>
		<h3 class="text-sm font-extrabold text-brand-slate">Keputusan Review Handoff</h3>
		<p class="text-xs text-slate-600">
			Terima untuk mengaktifkan akun klien beserta checklist onboarding otomatis, atau minta
			klarifikasi jika brief belum lengkap.
		</p>
	</div>

	<div class="grid gap-4 lg:grid-cols-2">
		<form
			method="post"
			action="?/approveBrief"
			class="flex flex-col justify-between gap-3 rounded-xl border border-emerald-200/90 bg-white p-4"
			use:enhance={enhanceWithToast({
				setPending: (pending) => (approving = pending),
				errorFallback: 'Gagal menyetujui handoff brief.',
				beforeSubmit: () => {
					if (!accountManagerId) {
						notify.error('Pilih Account Manager penanggung jawab.');
						return false;
					}
				},
				action: (actionData) =>
					typeof actionData.accountId === 'number'
						? { label: 'Buka Akun', href: `/app/accounts/${actionData.accountId}` }
						: null
			})}
		>
			<input type="hidden" name="dealId" value={item.dealId} />
			<input type="hidden" name="briefId" value={item.briefId} />

			<div class="space-y-3">
				<p class="text-xs font-bold tracking-[0.05em] text-emerald-700 uppercase">
					Setujui Handoff
				</p>
				<div class="space-y-1.5">
					<Label for="handoff-am-{item.dealId}">Account Manager Penanggung Jawab</Label>
					<Select
						id="handoff-am-{item.dealId}"
						name="accountManagerId"
						items={accountManagerItems}
						bind:value={accountManagerId}
						placeholder="Pilih Account Manager"
						required
					/>
				</div>
				<p class="text-xs leading-relaxed text-slate-500">
					Otomatis membuat akun klien, tugas onboarding dari template paket, kontrak awal 6 bulan,
					dan tautan portal klien.
				</p>
			</div>

			<Button
				type="submit"
				variant="teal"
				fullWidth
				loading={approving}
				disabled={requestingClarification || accountManagerItems.length === 0}
			>
				{#if !approving}
					<CheckCircleIcon class="size-4" weight="bold" aria-hidden="true" />
				{/if}
				<span>{approving ? 'Mengaktifkan...' : 'Terima'}</span>
			</Button>
		</form>

		<form
			method="post"
			action="?/requestClarification"
			class="flex flex-col justify-between gap-3 rounded-xl border border-amber-200/90 bg-white p-4"
			use:enhance={enhanceWithToast({
				setPending: (pending) => (requestingClarification = pending),
				errorFallback: 'Gagal mengirim permintaan klarifikasi.',
				beforeSubmit: () => {
					if (!clarificationReason.trim()) {
						notify.error('Alasan klarifikasi wajib diisi.');
						return false;
					}
				},
				onSuccess: () => {
					clarificationReason = '';
				}
			})}
		>
			<input type="hidden" name="dealId" value={item.dealId} />
			<input type="hidden" name="briefId" value={item.briefId} />

			<div class="space-y-3">
				<p class="text-xs font-bold tracking-[0.05em] text-amber-700 uppercase">
					Kembalikan ke Sales
				</p>
				<div class="space-y-1.5">
					<Label for="handoff-clarify-{item.dealId}">
						Alasan Klarifikasi <span class="text-rose-500">*</span>
					</Label>
					<Textarea
						id="handoff-clarify-{item.dealId}"
						name="reason"
						bind:value={clarificationReason}
						rows={3}
						required
						maxlength={2000}
						placeholder="Sebutkan detail yang kurang jelas, misalnya scope integrasi atau kontak teknis..."
					/>
				</div>
			</div>

			<Button
				type="submit"
				variant="outline"
				fullWidth
				loading={requestingClarification}
				disabled={approving}
				class="border-amber-300 text-amber-900 hover:bg-amber-50"
			>
				{#if !requestingClarification}
					<ArrowCounterClockwiseIcon class="size-4" weight="bold" aria-hidden="true" />
				{/if}
				<span>{requestingClarification ? 'Mengirim...' : 'Minta Klarifikasi'}</span>
			</Button>
		</form>
	</div>
</section>
