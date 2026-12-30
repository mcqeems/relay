<script lang="ts">
	import {
		ArrowSquareOutIcon,
		CrownSimpleIcon,
		EnvelopeSimpleIcon,
		GlobeIcon,
		PencilSimpleIcon,
		PhoneIcon,
		TrashIcon,
		UserPlusIcon
	} from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import { safeExternalHref } from '#lib/shared/format.ts';
	import type { ContactRow, OrganizationRow } from '../../shared/types.ts';

	let {
		organization,
		contacts,
		canEdit,
		onEditOrganization,
		onAddContact,
		onDeleteContact
	}: {
		organization: OrganizationRow;
		contacts: ContactRow[];
		canEdit: boolean;
		onEditOrganization: () => void;
		onAddContact: () => void;
		onDeleteContact: (person: ContactRow) => void;
	} = $props();

	const websiteHref = $derived(safeExternalHref(organization.website));
</script>

<Card class="p-5 shadow-sm">
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div class="min-w-0 space-y-2">
			<div class="flex flex-wrap items-center gap-2">
				<h2 class="text-base font-extrabold text-brand-slate">Profil Organisasi</h2>
				{#if organization.sector}
					<Badge tone="cyan">{organization.sector}</Badge>
				{/if}
			</div>
			{#if websiteHref}
				<a
					href={websiteHref}
					target="_blank"
					rel="noopener noreferrer"
					class="inline-flex items-center gap-1 text-xs font-medium text-brand-blue underline-offset-4 hover:underline"
				>
					<GlobeIcon class="size-3.5 shrink-0" aria-hidden="true" />
					<span>{organization.website}</span>
					<ArrowSquareOutIcon class="size-3 shrink-0" aria-hidden="true" />
				</a>
			{/if}
			<p class="max-w-2xl text-sm leading-relaxed text-slate-600">
				{organization.notes || 'Belum ada catatan profil untuk organisasi ini.'}
			</p>
		</div>

		{#if canEdit}
			<Button type="button" variant="outline" size="sm" onclick={onEditOrganization}>
				<PencilSimpleIcon class="size-4" aria-hidden="true" />
				<span>Ubah Profil</span>
			</Button>
		{/if}
	</div>
</Card>

<Card class="p-5 shadow-sm">
	<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
		<div>
			<h2 class="text-base font-extrabold text-brand-slate">Kontak &amp; Pemangku Kepentingan</h2>
			<p class="text-xs text-slate-500">Daftar kontak resmi untuk proses deal dan handoff.</p>
		</div>
		{#if canEdit}
			<Button type="button" variant="blue" size="sm" onclick={onAddContact}>
				<UserPlusIcon class="size-4" aria-hidden="true" />
				<span>Tambah Kontak</span>
			</Button>
		{/if}
	</div>

	{#if contacts.length === 0}
		<EmptyState
			title="Belum ada kontak terdaftar"
			description="Tambahkan pengambil keputusan atau PIC operasional organisasi ini."
			class="py-8"
		>
			{#snippet icon()}
				<UserPlusIcon class="size-5" aria-hidden="true" />
			{/snippet}
		</EmptyState>
	{:else}
		<ul class="grid gap-3 md:grid-cols-2">
			{#each contacts as person (person.id)}
				<li
					class="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-brand-surface/60 px-4 py-3"
				>
					<div class="min-w-0 flex-1 space-y-1">
						<div class="flex flex-wrap items-center gap-2">
							<span class="text-sm font-bold text-brand-slate">{person.name}</span>
							{#if person.isDecisionMaker}
								<Badge tone="yellow">
									<CrownSimpleIcon class="size-3" weight="fill" aria-hidden="true" />
									Decision Maker
								</Badge>
							{/if}
						</div>
						{#if person.title}
							<p class="text-xs text-slate-600">{person.title}</p>
						{/if}
						<div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
							{#if person.email}
								<span class="inline-flex items-center gap-1">
									<EnvelopeSimpleIcon class="size-3.5 shrink-0" aria-hidden="true" />
									{person.email}
								</span>
							{/if}
							{#if person.phone}
								<span class="inline-flex items-center gap-1">
									<PhoneIcon class="size-3.5 shrink-0" aria-hidden="true" />
									{person.phone}
								</span>
							{/if}
						</div>
					</div>

					{#if canEdit}
						<button
							type="button"
							onclick={() => onDeleteContact(person)}
							aria-label={`Hapus kontak ${person.name}`}
							class="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
						>
							<TrashIcon class="size-4" aria-hidden="true" />
						</button>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</Card>
