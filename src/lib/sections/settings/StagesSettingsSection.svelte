<script lang="ts">
	import { enhance } from '$app/forms';
	import { PencilSimpleIcon, PlusIcon, TrashIcon, WarningCircleIcon } from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Checkbox from '#lib/components/ui/Checkbox.svelte';
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';

	export type StageRow = {
		id: number;
		name: string;
		slug: string;
		position: number;
		requiresQuote: boolean;
		isClosedWon: boolean;
		isClosedLost: boolean;
		defaultProbability: number;
		dealCount: number;
	};

	let { stages }: { stages: StageRow[] } = $props();

	let createOpen = $state(false);
	let editOpen = $state(false);
	let deleteOpen = $state(false);
	let submitting = $state(false);
	let formError = $state<string | null>(null);

	let createName = $state('');
	let createSlug = $state('');
	let createPosition = $state('0');
	let createProbability = $state('20');
	let createRequiresQuote = $state(false);
	let createIsClosedWon = $state(false);
	let createIsClosedLost = $state(false);

	let editingStage = $state<StageRow | null>(null);
	let editName = $state('');
	let editSlug = $state('');
	let editPosition = $state('0');
	let editProbability = $state('20');
	let editRequiresQuote = $state(false);
	let editIsClosedWon = $state(false);
	let editIsClosedLost = $state(false);

	let deletingStage = $state<StageRow | null>(null);

	const triggerBtnClass =
		'inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-relay-blue px-4 text-sm font-semibold text-white shadow-sm transition-all hover:opacity-90 active:scale-[0.99]';

	function resetCreateForm() {
		const nextPos = stages.length > 0 ? Math.max(...stages.map((s) => s.position)) + 1 : 0;
		createName = '';
		createSlug = '';
		createPosition = String(nextPos);
		createProbability = '20';
		createRequiresQuote = false;
		createIsClosedWon = false;
		createIsClosedLost = false;
		formError = null;
	}

	function openEdit(stage: StageRow) {
		editingStage = stage;
		editName = stage.name;
		editSlug = stage.slug;
		editPosition = String(stage.position);
		editProbability = String(stage.defaultProbability);
		editRequiresQuote = stage.requiresQuote;
		editIsClosedWon = stage.isClosedWon;
		editIsClosedLost = stage.isClosedLost;
		formError = null;
		editOpen = true;
	}

	function openDelete(stage: StageRow) {
		deletingStage = stage;
		formError = null;
		deleteOpen = true;
	}

	function handleCreateWonChange(checked: boolean) {
		if (checked) createIsClosedLost = false;
	}

	function handleCreateLostChange(checked: boolean) {
		if (checked) createIsClosedWon = false;
	}

	function handleEditWonChange(checked: boolean) {
		if (checked) editIsClosedLost = false;
	}

	function handleEditLostChange(checked: boolean) {
		if (checked) editIsClosedWon = false;
	}
</script>

<Card class="overflow-hidden shadow-sm">
	<div
		class="flex flex-col gap-3 border-b border-slate-200/80 px-6 py-5 sm:flex-row sm:items-center sm:justify-between"
	>
		<div>
			<h2 class="text-lg font-extrabold text-brand-slate">Tahapan Pipeline</h2>
			<p class="mt-0.5 text-sm text-slate-600">
				Atur urutan kolom Kanban, kewajiban proposal/quote, serta penanda Closed-Won dan
				Closed-Lost.
			</p>
		</div>

		<Dialog
			bind:open={createOpen}
			title="Tambah Tahapan Pipeline"
			description="Definisikan kolom baru pada pipeline penjualan RELAY."
			onOpenChange={(open) => {
				if (open) resetCreateForm();
			}}
			triggerClass={triggerBtnClass}
		>
			{#snippet trigger()}
				<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
				<span>Tambah Tahapan</span>
			{/snippet}

			<form
				id="create-stage-form"
				method="post"
				action="?/createStage"
				class="space-y-4"
				use:enhance={() => {
					submitting = true;
					formError = null;
					return async ({ result, update }) => {
						submitting = false;
						if (result.type === 'failure') {
							formError =
								typeof result.data?.message === 'string'
									? result.data.message
									: 'Gagal menambahkan tahapan.';
							await update({ reset: false });
							return;
						}
						if (result.type === 'success') {
							createOpen = false;
						}
						await update({ reset: false });
					};
				}}
			>
				{#if formError}
					<div
						role="alert"
						class="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
					>
						<WarningCircleIcon
							class="mt-0.5 size-4 shrink-0 text-rose-600"
							weight="fill"
							aria-hidden="true"
						/>
						<span>{formError}</span>
					</div>
				{/if}

				<div class="space-y-1.5">
					<Label for="create-stage-name">Nama Tahapan</Label>
					<Input
						id="create-stage-name"
						name="name"
						bind:value={createName}
						placeholder="Contoh: Negosiasi Legal"
						maxlength={100}
						required
					/>
				</div>

				<div class="space-y-1.5">
					<Label for="create-stage-slug">Slug Unik</Label>
					<Input
						id="create-stage-slug"
						name="slug"
						bind:value={createSlug}
						placeholder="Otomatis dari nama jika dikosongkan"
						pattern="[a-z0-9]+(-[a-z0-9]+)*"
						maxlength={64}
					/>
					<p class="text-xs text-slate-500">Hanya huruf kecil, angka, dan tanda hubung.</p>
				</div>

				<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
					<div class="space-y-1.5">
						<Label for="create-stage-position">Urutan Posisi</Label>
						<Input
							id="create-stage-position"
							name="position"
							type="number"
							min={0}
							max={999}
							bind:value={createPosition}
							required
						/>
					</div>
					<div class="space-y-1.5">
						<Label for="create-stage-prob">Probabilitas Default (%)</Label>
						<Input
							id="create-stage-prob"
							name="defaultProbability"
							type="number"
							min={0}
							max={100}
							bind:value={createProbability}
							required
						/>
					</div>
				</div>

				<div class="space-y-2.5 rounded-xl border border-slate-200/80 bg-brand-surface/70 p-4">
					<input
						type="hidden"
						name="requiresQuote"
						value={createRequiresQuote ? 'true' : 'false'}
					/>
					<Checkbox
						bind:checked={createRequiresQuote}
						label="Wajib memiliki Proposal/Quote sebelum masuk tahapan ini"
					/>
					<input type="hidden" name="isClosedWon" value={createIsClosedWon ? 'true' : 'false'} />
					<Checkbox
						bind:checked={createIsClosedWon}
						onCheckedChange={handleCreateWonChange}
						label="Tandai sebagai Closed-Won (memicu Handoff Gate)"
					/>
					<input type="hidden" name="isClosedLost" value={createIsClosedLost ? 'true' : 'false'} />
					<Checkbox
						bind:checked={createIsClosedLost}
						onCheckedChange={handleCreateLostChange}
						label="Tandai sebagai Closed-Lost"
					/>
				</div>
			</form>

			{#snippet footer()}
				<Button type="button" variant="outline" size="sm" onclick={() => (createOpen = false)}>
					Batal
				</Button>
				<Button
					type="submit"
					form="create-stage-form"
					variant="primaryBlue"
					size="sm"
					disabled={submitting}
				>
					{submitting ? 'Menyimpan…' : 'Simpan Tahapan'}
				</Button>
			{/snippet}
		</Dialog>
	</div>

	{#if stages.length === 0}
		<div class="p-6">
			<EmptyState
				title="Belum ada tahapan pipeline"
				description="Tambahkan tahapan pertama agar tim Sales dapat mengelola deal di Kanban."
			/>
		</div>
	{:else}
		<div class="overflow-x-auto">
			<table class="w-full min-w-[700px] border-collapse text-left text-sm">
				<thead
					class="border-b border-slate-200/80 bg-brand-surface/80 text-xs font-bold tracking-[0.05em] text-slate-500 uppercase"
				>
					<tr>
						<th class="px-6 py-3.5">Posisi</th>
						<th class="px-4 py-3.5">Tahapan</th>
						<th class="px-4 py-3.5">Probabilitas</th>
						<th class="px-4 py-3.5">Aturan & Status</th>
						<th class="px-4 py-3.5">Deal Aktif</th>
						<th class="px-6 py-3.5 text-right">Aksi</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-slate-200/70">
					{#each stages as stage (stage.id)}
						<tr class="transition-colors hover:bg-slate-50/80">
							<td class="px-6 py-4 font-bold text-slate-600 tabular-nums">{stage.position}</td>
							<td class="px-4 py-4">
								<p class="font-bold text-brand-slate">{stage.name}</p>
								<p class="mt-0.5 font-mono text-xs text-slate-500">{stage.slug}</p>
							</td>
							<td class="px-4 py-4 font-semibold text-brand-slate tabular-nums">
								{stage.defaultProbability}%
							</td>
							<td class="px-4 py-4">
								<div class="flex flex-wrap gap-1.5">
									{#if stage.requiresQuote}
										<Badge tone="cyan">Wajib Quote</Badge>
									{/if}
									{#if stage.isClosedWon}
										<Badge tone="green" dot>Closed-Won</Badge>
									{:else if stage.isClosedLost}
										<Badge tone="red" dot>Closed-Lost</Badge>
									{:else}
										<Badge tone="neutral">Terbuka</Badge>
									{/if}
								</div>
							</td>
							<td class="px-4 py-4">
								<Badge tone={stage.dealCount > 0 ? 'blue' : 'neutral'}>
									{stage.dealCount} deal
								</Badge>
							</td>
							<td class="px-6 py-4">
								<div class="flex items-center justify-end gap-2">
									<Button
										type="button"
										variant="outline"
										size="sm"
										class="min-h-9 px-3"
										onclick={() => openEdit(stage)}
									>
										<PencilSimpleIcon class="size-4" aria-hidden="true" />
										<span>Ubah</span>
									</Button>
									<Button
										type="button"
										variant="ghost"
										size="sm"
										class="min-h-9 px-3 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
										onclick={() => openDelete(stage)}
									>
										<TrashIcon class="size-4" aria-hidden="true" />
										<span>Hapus</span>
									</Button>
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</Card>

<Dialog
	bind:open={editOpen}
	title="Ubah Tahapan Pipeline"
	description={editingStage ? `Perbarui pengaturan untuk "${editingStage.name}".` : undefined}
>
	{#if editingStage}
		<form
			id="edit-stage-form"
			method="post"
			action="?/updateStage"
			class="space-y-4"
			use:enhance={() => {
				submitting = true;
				formError = null;
				return async ({ result, update }) => {
					submitting = false;
					if (result.type === 'failure') {
						formError =
							typeof result.data?.message === 'string'
								? result.data.message
								: 'Gagal memperbarui tahapan.';
						await update({ reset: false });
						return;
					}
					if (result.type === 'success') {
						editOpen = false;
					}
					await update({ reset: false });
				};
			}}
		>
			<input type="hidden" name="id" value={editingStage.id} />

			{#if formError}
				<div
					role="alert"
					class="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
				>
					<WarningCircleIcon
						class="mt-0.5 size-4 shrink-0 text-rose-600"
						weight="fill"
						aria-hidden="true"
					/>
					<span>{formError}</span>
				</div>
			{/if}

			<div class="space-y-1.5">
				<Label for="edit-stage-name">Nama Tahapan</Label>
				<Input id="edit-stage-name" name="name" bind:value={editName} maxlength={100} required />
			</div>

			<div class="space-y-1.5">
				<Label for="edit-stage-slug">Slug Unik</Label>
				<Input
					id="edit-stage-slug"
					name="slug"
					bind:value={editSlug}
					pattern="[a-z0-9]+(-[a-z0-9]+)*"
					maxlength={64}
					required
				/>
			</div>

			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="edit-stage-position">Urutan Posisi</Label>
					<Input
						id="edit-stage-position"
						name="position"
						type="number"
						min={0}
						max={999}
						bind:value={editPosition}
						required
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="edit-stage-prob">Probabilitas Default (%)</Label>
					<Input
						id="edit-stage-prob"
						name="defaultProbability"
						type="number"
						min={0}
						max={100}
						bind:value={editProbability}
						required
					/>
				</div>
			</div>

			<div class="space-y-2.5 rounded-xl border border-slate-200/80 bg-brand-surface/70 p-4">
				<input type="hidden" name="requiresQuote" value={editRequiresQuote ? 'true' : 'false'} />
				<Checkbox
					bind:checked={editRequiresQuote}
					label="Wajib memiliki Proposal/Quote sebelum masuk tahapan ini"
				/>
				<input type="hidden" name="isClosedWon" value={editIsClosedWon ? 'true' : 'false'} />
				<Checkbox
					bind:checked={editIsClosedWon}
					onCheckedChange={handleEditWonChange}
					label="Tandai sebagai Closed-Won (memicu Handoff Gate)"
				/>
				<input type="hidden" name="isClosedLost" value={editIsClosedLost ? 'true' : 'false'} />
				<Checkbox
					bind:checked={editIsClosedLost}
					onCheckedChange={handleEditLostChange}
					label="Tandai sebagai Closed-Lost"
				/>
			</div>
		</form>
	{/if}

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (editOpen = false)}>
			Batal
		</Button>
		<Button
			type="submit"
			form="edit-stage-form"
			variant="primaryBlue"
			size="sm"
			disabled={submitting}
		>
			{submitting ? 'Menyimpan…' : 'Simpan Perubahan'}
		</Button>
	{/snippet}
</Dialog>

<Dialog
	bind:open={deleteOpen}
	title="Hapus Tahapan Pipeline"
	maxWidth="sm"
	description={deletingStage
		? `Konfirmasi penghapusan tahapan "${deletingStage.name}".`
		: undefined}
>
	{#if deletingStage}
		<form
			id="delete-stage-form"
			method="post"
			action="?/deleteStage"
			class="space-y-4"
			use:enhance={() => {
				submitting = true;
				formError = null;
				return async ({ result, update }) => {
					submitting = false;
					if (result.type === 'failure') {
						formError =
							typeof result.data?.message === 'string'
								? result.data.message
								: 'Tahapan tidak dapat dihapus.';
						await update({ reset: false });
						return;
					}
					if (result.type === 'success') {
						deleteOpen = false;
					}
					await update({ reset: false });
				};
			}}
		>
			<input type="hidden" name="id" value={deletingStage.id} />

			{#if formError}
				<div
					role="alert"
					class="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
				>
					<WarningCircleIcon
						class="mt-0.5 size-4 shrink-0 text-rose-600"
						weight="fill"
						aria-hidden="true"
					/>
					<span>{formError}</span>
				</div>
			{/if}

			{#if deletingStage.dealCount > 0}
				<div
					class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
				>
					Tahapan ini masih digunakan oleh <strong>{deletingStage.dealCount} deal</strong>. Sistem
					akan menolak penghapusan sampai semua deal dipindahkan ke tahapan lain.
				</div>
			{:else}
				<p class="text-sm leading-relaxed text-slate-600">
					Tahapan <strong class="text-brand-slate">{deletingStage.name}</strong> tidak memiliki deal terkait
					dan akan dihapus secara permanen.
				</p>
			{/if}
		</form>
	{/if}

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (deleteOpen = false)}>
			Batal
		</Button>
		<Button
			type="submit"
			form="delete-stage-form"
			size="sm"
			class="bg-rose-600 text-white hover:bg-rose-700"
			disabled={submitting}
		>
			{submitting ? 'Menghapus…' : 'Hapus Tahapan'}
		</Button>
	{/snippet}
</Dialog>
