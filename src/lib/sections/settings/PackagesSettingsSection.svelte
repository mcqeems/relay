<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		ListChecksIcon,
		PencilSimpleIcon,
		PlusIcon,
		TrashIcon,
		WarningCircleIcon
	} from 'phosphor-svelte';
	import Badge, { type BadgeTone } from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import Textarea from '#lib/components/ui/Textarea.svelte';

	export type TaskTemplateRow = {
		id: number;
		packageId: number;
		title: string;
		ownerType: 'internal' | 'client';
		requirementType: 'link' | 'form' | 'approval' | 'none';
		dueOffsetDays: number;
		position: number;
	};

	export type ServicePackageRow = {
		id: number;
		name: string;
		description: string;
		defaultSlaDays: number;
		dealCount: number;
		accountCount: number;
		briefCount: number;
		templates: TaskTemplateRow[];
	};

	let { packages }: { packages: ServicePackageRow[] } = $props();

	const ownerOptions: SelectItem[] = [
		{ value: 'internal', label: 'Internal (Tim RELAY)' },
		{ value: 'client', label: 'Klien (Portal Klien)' }
	];

	const requirementOptions: SelectItem[] = [
		{ value: 'none', label: 'Standar (Tanpa bukti)' },
		{ value: 'link', label: 'Tautan (URL)' },
		{ value: 'form', label: 'Formulir (Teks)' },
		{ value: 'approval', label: 'Persetujuan' }
	];

	const ownerMeta: Record<TaskTemplateRow['ownerType'], { label: string; tone: BadgeTone }> = {
		internal: { label: 'Internal', tone: 'blue' },
		client: { label: 'Klien', tone: 'teal' }
	};

	const requirementLabels: Record<TaskTemplateRow['requirementType'], string> = {
		none: 'Standar',
		link: 'Tautan',
		form: 'Formulir',
		approval: 'Persetujuan'
	};

	const triggerBtnClass =
		'inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-relay-blue px-4 text-sm font-semibold text-white shadow-sm transition-all hover:opacity-90 active:scale-[0.99]';

	let submitting = $state(false);
	let formError = $state<string | null>(null);

	let createPkgOpen = $state(false);
	let pkgName = $state('');
	let pkgDescription = $state('');
	let pkgSlaDays = $state('14');

	let editPkgOpen = $state(false);
	let editingPkg = $state<ServicePackageRow | null>(null);
	let editPkgName = $state('');
	let editPkgDescription = $state('');
	let editPkgSlaDays = $state('14');

	let deletePkgOpen = $state(false);
	let deletingPkg = $state<ServicePackageRow | null>(null);

	let createTplOpen = $state(false);
	let tplTargetPkg = $state<ServicePackageRow | null>(null);
	let tplTitle = $state('');
	let tplOwnerType = $state<'internal' | 'client'>('client');
	let tplRequirementType = $state<'link' | 'form' | 'approval' | 'none'>('link');
	let tplDueOffset = $state('3');
	let tplPosition = $state('1');

	let editTplOpen = $state(false);
	let editingTpl = $state<TaskTemplateRow | null>(null);
	let editTplTitle = $state('');
	let editTplOwnerType = $state<'internal' | 'client'>('internal');
	let editTplRequirementType = $state<'link' | 'form' | 'approval' | 'none'>('none');
	let editTplDueOffset = $state('3');
	let editTplPosition = $state('1');

	let deleteTplOpen = $state(false);
	let deletingTpl = $state<TaskTemplateRow | null>(null);

	function resetCreatePkg() {
		pkgName = '';
		pkgDescription = '';
		pkgSlaDays = '14';
		formError = null;
	}

	function openEditPkg(pkg: ServicePackageRow) {
		editingPkg = pkg;
		editPkgName = pkg.name;
		editPkgDescription = pkg.description;
		editPkgSlaDays = String(pkg.defaultSlaDays);
		formError = null;
		editPkgOpen = true;
	}

	function openDeletePkg(pkg: ServicePackageRow) {
		deletingPkg = pkg;
		formError = null;
		deletePkgOpen = true;
	}

	function openCreateTpl(pkg: ServicePackageRow) {
		tplTargetPkg = pkg;
		tplTitle = '';
		tplOwnerType = 'client';
		tplRequirementType = 'link';
		tplDueOffset = '3';
		const nextPos =
			pkg.templates.length > 0 ? Math.max(...pkg.templates.map((t) => t.position)) + 1 : 1;
		tplPosition = String(nextPos);
		formError = null;
		createTplOpen = true;
	}

	function openEditTpl(tpl: TaskTemplateRow) {
		editingTpl = tpl;
		editTplTitle = tpl.title;
		editTplOwnerType = tpl.ownerType;
		editTplRequirementType = tpl.requirementType;
		editTplDueOffset = String(tpl.dueOffsetDays);
		editTplPosition = String(tpl.position);
		formError = null;
		editTplOpen = true;
	}

	function openDeleteTpl(tpl: TaskTemplateRow) {
		deletingTpl = tpl;
		formError = null;
		deleteTplOpen = true;
	}
</script>

<div class="space-y-5">
	<Card
		class="flex flex-col gap-3 px-6 py-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
	>
		<div>
			<h2 class="text-lg font-extrabold text-brand-slate">Paket Layanan & Template Tugas</h2>
			<p class="mt-0.5 text-sm text-slate-600">
				Setiap persetujuan Handoff Gate otomatis membuat tugas onboarding berdasarkan template
				paket.
			</p>
		</div>

		<Dialog
			bind:open={createPkgOpen}
			title="Tambah Paket Layanan"
			description="Buat paket baru lengkap dengan target SLA default onboarding."
			onOpenChange={(open) => {
				if (open) resetCreatePkg();
			}}
			triggerClass={triggerBtnClass}
		>
			{#snippet trigger()}
				<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
				<span>Tambah Paket</span>
			{/snippet}

			<form
				id="create-pkg-form"
				method="post"
				action="?/createPackage"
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
									: 'Gagal menambahkan paket.';
							await update({ reset: false });
							return;
						}
						if (result.type === 'success') {
							createPkgOpen = false;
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
					<Label for="create-pkg-name">Nama Paket</Label>
					<Input
						id="create-pkg-name"
						name="name"
						bind:value={pkgName}
						placeholder="Contoh: Enterprise Retainer"
						maxlength={120}
						required
					/>
				</div>

				<div class="space-y-1.5">
					<Label for="create-pkg-sla">Target SLA Default (hari)</Label>
					<Input
						id="create-pkg-sla"
						name="defaultSlaDays"
						type="number"
						min={1}
						max={365}
						bind:value={pkgSlaDays}
						required
					/>
				</div>

				<div class="space-y-1.5">
					<Label for="create-pkg-desc">Deskripsi Paket</Label>
					<Textarea
						id="create-pkg-desc"
						name="description"
						bind:value={pkgDescription}
						placeholder="Ringkasan ruang lingkup layanan dan ekspektasi onboarding"
						maxlength={1000}
					/>
				</div>
			</form>

			{#snippet footer()}
				<Button type="button" variant="outline" size="sm" onclick={() => (createPkgOpen = false)}>
					Batal
				</Button>
				<Button
					type="submit"
					form="create-pkg-form"
					variant="primaryBlue"
					size="sm"
					disabled={submitting}
				>
					{submitting ? 'Menyimpan…' : 'Simpan Paket'}
				</Button>
			{/snippet}
		</Dialog>
	</Card>

	{#if packages.length === 0}
		<EmptyState
			title="Belum ada paket layanan"
			description="Tambahkan paket layanan agar checklist onboarding klien dapat dibuat otomatis."
		/>
	{:else}
		<div class="grid grid-cols-1 gap-5">
			{#each packages as pkg (pkg.id)}
				<Card class="overflow-hidden shadow-sm">
					<div
						class="flex flex-col gap-4 border-b border-slate-200/80 bg-brand-surface/50 px-6 py-5 sm:flex-row sm:items-start sm:justify-between"
					>
						<div class="min-w-0 space-y-1.5">
							<div class="flex flex-wrap items-center gap-2">
								<h3 class="text-base font-extrabold text-brand-slate">{pkg.name}</h3>
								<Badge tone="teal">SLA {pkg.defaultSlaDays} hari</Badge>
								<Badge tone="neutral">{pkg.templates.length} template</Badge>
							</div>
							{#if pkg.description}
								<p class="max-w-2xl text-sm leading-relaxed text-slate-600">{pkg.description}</p>
							{/if}
							<p class="text-xs text-slate-500 tabular-nums">
								Digunakan oleh {pkg.dealCount} deal · {pkg.briefCount} brief · {pkg.accountCount} akun
							</p>
						</div>

						<div class="flex shrink-0 flex-wrap items-center gap-2">
							<Button
								type="button"
								variant="outline"
								size="sm"
								class="min-h-9 px-3"
								onclick={() => openEditPkg(pkg)}
							>
								<PencilSimpleIcon class="size-4" aria-hidden="true" />
								<span>Ubah Paket</span>
							</Button>
							<Button
								type="button"
								variant="ghost"
								size="sm"
								class="min-h-9 px-3 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
								onclick={() => openDeletePkg(pkg)}
							>
								<TrashIcon class="size-4" aria-hidden="true" />
								<span>Hapus</span>
							</Button>
						</div>
					</div>

					<div class="px-6 py-4">
						<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
							<div
								class="flex items-center gap-2 text-xs font-bold tracking-[0.06em] text-slate-500 uppercase"
							>
								<ListChecksIcon class="size-4" aria-hidden="true" />
								<span>Template Tugas Onboarding</span>
							</div>
							<Button
								type="button"
								variant="outline"
								size="sm"
								class="min-h-8 px-3 text-xs"
								onclick={() => openCreateTpl(pkg)}
							>
								<PlusIcon class="size-3.5" weight="bold" aria-hidden="true" />
								<span>Tambah Template</span>
							</Button>
						</div>

						{#if pkg.templates.length === 0}
							<p
								class="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-center text-sm text-slate-500"
							>
								Belum ada template tugas untuk paket ini.
							</p>
						{:else}
							<div class="overflow-x-auto rounded-xl border border-slate-200/80">
								<table class="w-full min-w-[600px] border-collapse text-left text-sm">
									<thead
										class="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-bold tracking-[0.05em] text-slate-500 uppercase"
									>
										<tr>
											<th class="px-4 py-2.5">Urut</th>
											<th class="px-4 py-2.5">Judul Tugas</th>
											<th class="px-4 py-2.5">Pemilik</th>
											<th class="px-4 py-2.5">Bukti</th>
											<th class="px-4 py-2.5">Tenggat</th>
											<th class="px-4 py-2.5 text-right">Aksi</th>
										</tr>
									</thead>
									<tbody class="divide-y divide-slate-200/60">
										{#each pkg.templates as tpl (tpl.id)}
											{@const oMeta = ownerMeta[tpl.ownerType]}
											<tr class="hover:bg-slate-50/70">
												<td class="px-4 py-3 font-semibold text-slate-500 tabular-nums">
													{tpl.position}
												</td>
												<td class="px-4 py-3 font-semibold text-brand-slate">{tpl.title}</td>
												<td class="px-4 py-3">
													<Badge tone={oMeta.tone}>{oMeta.label}</Badge>
												</td>
												<td class="px-4 py-3 text-slate-600">
													{requirementLabels[tpl.requirementType]}
												</td>
												<td class="px-4 py-3 font-medium text-slate-700 tabular-nums">
													H+{tpl.dueOffsetDays}
												</td>
												<td class="px-4 py-3">
													<div class="flex items-center justify-end gap-1.5">
														<Button
															type="button"
															variant="ghost"
															size="sm"
															class="min-h-8 px-2.5 text-xs"
															onclick={() => openEditTpl(tpl)}
														>
															<PencilSimpleIcon class="size-3.5" aria-hidden="true" />
															<span>Ubah</span>
														</Button>
														<Button
															type="button"
															variant="ghost"
															size="sm"
															class="min-h-8 px-2.5 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
															onclick={() => openDeleteTpl(tpl)}
														>
															<TrashIcon class="size-3.5" aria-hidden="true" />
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
					</div>
				</Card>
			{/each}
		</div>
	{/if}
</div>

<Dialog
	bind:open={editPkgOpen}
	title="Ubah Paket Layanan"
	description={editingPkg ? `Perbarui detail paket "${editingPkg.name}".` : undefined}
>
	{#if editingPkg}
		<form
			id="edit-pkg-form"
			method="post"
			action="?/updatePackage"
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
								: 'Gagal memperbarui paket.';
						await update({ reset: false });
						return;
					}
					if (result.type === 'success') {
						editPkgOpen = false;
					}
					await update({ reset: false });
				};
			}}
		>
			<input type="hidden" name="id" value={editingPkg.id} />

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
				<Label for="edit-pkg-name">Nama Paket</Label>
				<Input id="edit-pkg-name" name="name" bind:value={editPkgName} maxlength={120} required />
			</div>

			<div class="space-y-1.5">
				<Label for="edit-pkg-sla">Target SLA Default (hari)</Label>
				<Input
					id="edit-pkg-sla"
					name="defaultSlaDays"
					type="number"
					min={1}
					max={365}
					bind:value={editPkgSlaDays}
					required
				/>
			</div>

			<div class="space-y-1.5">
				<Label for="edit-pkg-desc">Deskripsi Paket</Label>
				<Textarea
					id="edit-pkg-desc"
					name="description"
					bind:value={editPkgDescription}
					maxlength={1000}
				/>
			</div>
		</form>
	{/if}

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (editPkgOpen = false)}>
			Batal
		</Button>
		<Button
			type="submit"
			form="edit-pkg-form"
			variant="primaryBlue"
			size="sm"
			disabled={submitting}
		>
			{submitting ? 'Menyimpan…' : 'Simpan Perubahan'}
		</Button>
	{/snippet}
</Dialog>

<Dialog
	bind:open={deletePkgOpen}
	title="Hapus Paket Layanan"
	maxWidth="sm"
	description={deletingPkg ? `Konfirmasi penghapusan paket "${deletingPkg.name}".` : undefined}
>
	{#if deletingPkg}
		<form
			id="delete-pkg-form"
			method="post"
			action="?/deletePackage"
			class="space-y-3"
			use:enhance={() => {
				submitting = true;
				formError = null;
				return async ({ result, update }) => {
					submitting = false;
					if (result.type === 'failure') {
						formError =
							typeof result.data?.message === 'string'
								? result.data.message
								: 'Gagal menghapus paket.';
						await update({ reset: false });
						return;
					}
					if (result.type === 'success') {
						deletePkgOpen = false;
					}
					await update({ reset: false });
				};
			}}
		>
			<input type="hidden" name="id" value={deletingPkg.id} />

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

			<p class="text-sm leading-relaxed text-slate-600">
				Menghapus paket <strong class="text-brand-slate">{deletingPkg.name}</strong> juga akan
				menghapus
				<strong>{deletingPkg.templates.length} template tugas</strong> di dalamnya. Referensi paket pada
				deal, brief, atau akun yang sudah ada akan dilepas tanpa menghapus data tersebut.
			</p>
		</form>
	{/if}

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (deletePkgOpen = false)}>
			Batal
		</Button>
		<Button
			type="submit"
			form="delete-pkg-form"
			size="sm"
			class="bg-rose-600 text-white hover:bg-rose-700"
			disabled={submitting}
		>
			{submitting ? 'Menghapus…' : 'Hapus Paket'}
		</Button>
	{/snippet}
</Dialog>

<Dialog
	bind:open={createTplOpen}
	title="Tambah Template Tugas"
	description={tplTargetPkg
		? `Tambahkan template tugas onboarding untuk paket "${tplTargetPkg.name}".`
		: undefined}
>
	{#if tplTargetPkg}
		<form
			id="create-tpl-form"
			method="post"
			action="?/createTemplate"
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
								: 'Gagal menambahkan template.';
						await update({ reset: false });
						return;
					}
					if (result.type === 'success') {
						createTplOpen = false;
					}
					await update({ reset: false });
				};
			}}
		>
			<input type="hidden" name="packageId" value={tplTargetPkg.id} />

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
				<Label for="create-tpl-title">Judul Tugas</Label>
				<Input
					id="create-tpl-title"
					name="title"
					bind:value={tplTitle}
					placeholder="Contoh: Kirim tautan akses GA4 / Brand Guide"
					maxlength={200}
					required
				/>
			</div>

			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="create-tpl-owner">Penanggung Jawab</Label>
					<Select
						id="create-tpl-owner"
						name="ownerType"
						items={ownerOptions}
						bind:value={tplOwnerType}
						required
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="create-tpl-req">Tipe Bukti</Label>
					<Select
						id="create-tpl-req"
						name="requirementType"
						items={requirementOptions}
						bind:value={tplRequirementType}
						required
					/>
				</div>
			</div>

			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="create-tpl-offset">Tenggat (H+hari)</Label>
					<Input
						id="create-tpl-offset"
						name="dueOffsetDays"
						type="number"
						min={0}
						max={365}
						bind:value={tplDueOffset}
						required
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="create-tpl-pos">Urutan Posisi</Label>
					<Input
						id="create-tpl-pos"
						name="position"
						type="number"
						min={0}
						max={999}
						bind:value={tplPosition}
						required
					/>
				</div>
			</div>
		</form>
	{/if}

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (createTplOpen = false)}>
			Batal
		</Button>
		<Button
			type="submit"
			form="create-tpl-form"
			variant="primaryBlue"
			size="sm"
			disabled={submitting}
		>
			{submitting ? 'Menyimpan…' : 'Simpan Template'}
		</Button>
	{/snippet}
</Dialog>

<Dialog
	bind:open={editTplOpen}
	title="Ubah Template Tugas"
	description={editingTpl ? `Perbarui template "${editingTpl.title}".` : undefined}
>
	{#if editingTpl}
		<form
			id="edit-tpl-form"
			method="post"
			action="?/updateTemplate"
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
								: 'Gagal memperbarui template.';
						await update({ reset: false });
						return;
					}
					if (result.type === 'success') {
						editTplOpen = false;
					}
					await update({ reset: false });
				};
			}}
		>
			<input type="hidden" name="id" value={editingTpl.id} />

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
				<Label for="edit-tpl-title">Judul Tugas</Label>
				<Input
					id="edit-tpl-title"
					name="title"
					bind:value={editTplTitle}
					maxlength={200}
					required
				/>
			</div>

			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="edit-tpl-owner">Penanggung Jawab</Label>
					<Select
						id="edit-tpl-owner"
						name="ownerType"
						items={ownerOptions}
						bind:value={editTplOwnerType}
						required
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="edit-tpl-req">Tipe Bukti</Label>
					<Select
						id="edit-tpl-req"
						name="requirementType"
						items={requirementOptions}
						bind:value={editTplRequirementType}
						required
					/>
				</div>
			</div>

			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="edit-tpl-offset">Tenggat (H+hari)</Label>
					<Input
						id="edit-tpl-offset"
						name="dueOffsetDays"
						type="number"
						min={0}
						max={365}
						bind:value={editTplDueOffset}
						required
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="edit-tpl-pos">Urutan Posisi</Label>
					<Input
						id="edit-tpl-pos"
						name="position"
						type="number"
						min={0}
						max={999}
						bind:value={editTplPosition}
						required
					/>
				</div>
			</div>
		</form>
	{/if}

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (editTplOpen = false)}>
			Batal
		</Button>
		<Button
			type="submit"
			form="edit-tpl-form"
			variant="primaryBlue"
			size="sm"
			disabled={submitting}
		>
			{submitting ? 'Menyimpan…' : 'Simpan Perubahan'}
		</Button>
	{/snippet}
</Dialog>

<Dialog
	bind:open={deleteTplOpen}
	title="Hapus Template Tugas"
	maxWidth="sm"
	description={deletingTpl ? `Konfirmasi penghapusan template "${deletingTpl.title}".` : undefined}
>
	{#if deletingTpl}
		<form
			id="delete-tpl-form"
			method="post"
			action="?/deleteTemplate"
			class="space-y-3"
			use:enhance={() => {
				submitting = true;
				formError = null;
				return async ({ result, update }) => {
					submitting = false;
					if (result.type === 'failure') {
						formError =
							typeof result.data?.message === 'string'
								? result.data.message
								: 'Gagal menghapus template.';
						await update({ reset: false });
						return;
					}
					if (result.type === 'success') {
						deleteTplOpen = false;
					}
					await update({ reset: false });
				};
			}}
		>
			<input type="hidden" name="id" value={deletingTpl.id} />
			<p class="text-sm leading-relaxed text-slate-600">
				Template <strong class="text-brand-slate">{deletingTpl.title}</strong> akan dihapus. Tugas yang
				sudah dibuat pada akun klien aktif tidak ikut terhapus.
			</p>
		</form>
	{/if}

	{#snippet footer()}
		<Button type="button" variant="outline" size="sm" onclick={() => (deleteTplOpen = false)}>
			Batal
		</Button>
		<Button
			type="submit"
			form="delete-tpl-form"
			size="sm"
			class="bg-rose-600 text-white hover:bg-rose-700"
			disabled={submitting}
		>
			{submitting ? 'Menghapus…' : 'Hapus Template'}
		</Button>
	{/snippet}
</Dialog>
