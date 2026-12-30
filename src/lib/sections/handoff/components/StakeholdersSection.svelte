<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		CircleNotchIcon,
		EnvelopeSimpleIcon,
		PhoneIcon,
		PlusIcon,
		TrashIcon,
		UsersThreeIcon
	} from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import { stakeholderRoleValues, type StakeholderRole } from '#lib/shared/enums.ts';
	import { enhanceWithToast } from '#lib/shared/forms.ts';
	import { stakeholderRoleMeta, toSelectItems } from '#lib/shared/labels.ts';
	import { notify } from '#lib/shared/toast.ts';
	import type { HandoffContact, HandoffStakeholder } from '../types.ts';

	let {
		dealId,
		contacts,
		stakeholders,
		canEdit
	}: {
		dealId: number;
		contacts: HandoffContact[];
		stakeholders: HandoffStakeholder[];
		canEdit: boolean;
	} = $props();

	let selectedContactId = $derived.by(() => {
		void dealId;
		return '';
	});
	let selectedRoleType = $derived.by<StakeholderRole>(() => {
		void dealId;
		return 'daily_operator';
	});
	let notes = $derived.by(() => {
		void dealId;
		return '';
	});
	let adding = $state(false);
	let removingId = $state<number | null>(null);

	const roleItems: SelectItem[] = toSelectItems(stakeholderRoleMeta, stakeholderRoleValues);

	const mappedContactIds = $derived(new Set(stakeholders.map((item) => item.contactId)));
	const availableContacts = $derived(
		contacts.filter((contact) => !mappedContactIds.has(contact.id))
	);
	const contactItems = $derived<SelectItem[]>(
		availableContacts.map((contact) => ({
			value: String(contact.id),
			label: contact.title ? `${contact.name} — ${contact.title}` : contact.name
		}))
	);
</script>

<section
	aria-labelledby="stakeholders-heading-{dealId}"
	class="rounded-2xl border border-slate-200/80 bg-brand-surface/70 p-4 sm:p-5"
>
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex items-center gap-2">
			<div
				class="flex size-8 items-center justify-center rounded-lg bg-white text-brand-blue shadow-2xs ring-1 ring-slate-200/80"
			>
				<UsersThreeIcon class="size-4" weight="duotone" aria-hidden="true" />
			</div>
			<div>
				<h3 id="stakeholders-heading-{dealId}" class="text-sm font-extrabold text-brand-slate">
					Pemetaan Stakeholder
				</h3>
				<p class="text-xs text-slate-500">
					Kontak klien yang terlibat selama onboarding &amp; operasi
				</p>
			</div>
		</div>
		<Badge tone="neutral">{stakeholders.length} terpetakan</Badge>
	</div>

	{#if stakeholders.length === 0}
		<p
			class="mt-4 rounded-xl border border-dashed border-slate-300 bg-white/80 px-4 py-5 text-center text-sm text-slate-500"
		>
			Belum ada stakeholder dipetakan untuk deal ini.
		</p>
	{:else}
		<ul class="mt-4 flex flex-col gap-2.5">
			{#each stakeholders as stakeholder (stakeholder.id)}
				{@const roleBadge = stakeholderRoleMeta[stakeholder.roleType]}
				<li
					class="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-3 shadow-2xs"
				>
					<div class="min-w-0 flex-1 space-y-1">
						<div class="flex flex-wrap items-center gap-2">
							<span class="truncate text-sm font-bold text-brand-slate">
								{stakeholder.contactName}
							</span>
							<Badge tone={roleBadge.tone} dot>{roleBadge.label}</Badge>
						</div>
						{#if stakeholder.contactTitle}
							<p class="text-xs font-medium text-slate-600">{stakeholder.contactTitle}</p>
						{/if}
						<div class="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-slate-500">
							{#if stakeholder.contactEmail}
								<span class="inline-flex items-center gap-1">
									<EnvelopeSimpleIcon class="size-3.5 shrink-0" aria-hidden="true" />
									<span>{stakeholder.contactEmail}</span>
								</span>
							{/if}
							{#if stakeholder.contactPhone}
								<span class="inline-flex items-center gap-1 tabular-nums">
									<PhoneIcon class="size-3.5 shrink-0" aria-hidden="true" />
									<span>{stakeholder.contactPhone}</span>
								</span>
							{/if}
						</div>
						{#if stakeholder.notes}
							<p class="pt-0.5 text-xs leading-relaxed text-slate-600">
								Catatan: {stakeholder.notes}
							</p>
						{/if}
					</div>

					{#if canEdit}
						<form
							method="post"
							action="?/removeStakeholder"
							use:enhance={enhanceWithToast({
								setPending: (pending) => (removingId = pending ? stakeholder.id : null),
								errorFallback: 'Gagal menghapus stakeholder.'
							})}
						>
							<input type="hidden" name="dealId" value={dealId} />
							<input type="hidden" name="stakeholderId" value={stakeholder.id} />
							<button
								type="submit"
								disabled={removingId === stakeholder.id}
								aria-label="Hapus stakeholder {stakeholder.contactName}"
								class="inline-flex size-9 cursor-pointer items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 disabled:pointer-events-none disabled:opacity-50"
							>
								{#if removingId === stakeholder.id}
									<CircleNotchIcon class="size-4 animate-spin" aria-hidden="true" />
								{:else}
									<TrashIcon class="size-4" aria-hidden="true" />
								{/if}
							</button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}

	{#if canEdit}
		<div class="mt-4 border-t border-slate-200/80 pt-4">
			{#if contacts.length === 0}
				<p class="text-xs text-slate-500">
					Organisasi klien ini belum memiliki kontak terdaftar. Tambahkan kontak terlebih dahulu di
					halaman Pipeline.
				</p>
			{:else if availableContacts.length === 0}
				<p class="text-xs text-slate-500">
					Seluruh kontak dari organisasi ini sudah dipetakan sebagai stakeholder.
				</p>
			{:else}
				<form
					method="post"
					action="?/addStakeholder"
					class="space-y-3"
					use:enhance={enhanceWithToast({
						setPending: (pending) => (adding = pending),
						errorFallback: 'Gagal menambahkan stakeholder.',
						beforeSubmit: () => {
							if (
								!selectedContactId ||
								!availableContacts.some((contact) => String(contact.id) === selectedContactId)
							) {
								notify.error('Pilih kontak klien sebelum menambahkan stakeholder.');
								return false;
							}
						},
						onSuccess: () => {
							selectedContactId = '';
							notes = '';
						}
					})}
				>
					<input type="hidden" name="dealId" value={dealId} />
					<div class="grid gap-3 sm:grid-cols-2">
						<div class="space-y-1.5">
							<Label for="stakeholder-contact-{dealId}">Kontak Organisasi</Label>
							<Select
								id="stakeholder-contact-{dealId}"
								name="contactId"
								items={contactItems}
								bind:value={selectedContactId}
								placeholder="Pilih kontak klien"
								required
							/>
						</div>
						<div class="space-y-1.5">
							<Label for="stakeholder-role-{dealId}">Peran Stakeholder</Label>
							<Select
								id="stakeholder-role-{dealId}"
								name="roleType"
								items={roleItems}
								bind:value={selectedRoleType}
								placeholder="Pilih peran"
								required
							/>
						</div>
					</div>
					<div class="flex flex-col gap-3 sm:flex-row sm:items-end">
						<div class="min-w-0 flex-1 space-y-1.5">
							<Label for="stakeholder-notes-{dealId}">Catatan Peran (opsional)</Label>
							<Input
								id="stakeholder-notes-{dealId}"
								name="notes"
								bind:value={notes}
								maxlength={1000}
								placeholder="Contoh: Persetujuan jadwal kickoff & aset brand"
							/>
						</div>
						<Button type="submit" variant="outline" size="md" loading={adding} class="shrink-0">
							{#if !adding}
								<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
							{/if}
							<span>{adding ? 'Menambah...' : 'Tambah'}</span>
						</Button>
					</div>
				</form>
			{/if}
		</div>
	{/if}
</section>
