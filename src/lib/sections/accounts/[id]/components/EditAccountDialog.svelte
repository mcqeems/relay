<script lang="ts">
	import { untrack } from 'svelte';
	import FormDialog from '#lib/components/ui/FormDialog.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import { accountStatusMeta, toSelectItems } from '#lib/shared/labels.ts';
	import type { AccountRowData, ManagerOption } from '../types.ts';

	const statusItems: SelectItem[] = toSelectItems(accountStatusMeta);

	let {
		open = $bindable(false),
		account,
		managers
	}: {
		open?: boolean;
		account: AccountRowData;
		managers: ManagerOption[];
	} = $props();

	let selectedStatus = $derived(open ? untrack(() => account.status) : 'onboarding');
	let selectedManagerId = $derived(
		open ? untrack(() => account.accountManagerId ?? 'none') : 'none'
	);

	const managerItems = $derived<SelectItem[]>([
		{ value: 'none', label: 'Belum ditugaskan' },
		...managers.map((manager) => ({
			value: manager.id,
			label: `${manager.name} (${manager.role.toUpperCase()})`
		}))
	]);
</script>

<FormDialog
	bind:open
	title="Ubah Pengaturan Akun"
	description="Perbarui status siklus hidup akun atau tugaskan Account Manager yang bertanggung jawab."
	action="?/updateAccount"
	submitVariant="blue"
	submitLabel="Simpan Perubahan"
	submittingLabel="Menyimpan…"
	errorFallback="Gagal memperbarui pengaturan akun."
>
	<div class="space-y-1.5">
		<Label for="account-status">Status Akun</Label>
		<Select
			id="account-status"
			name="status"
			items={statusItems}
			bind:value={selectedStatus}
			required
		/>
		<p class="text-xs text-slate-500">
			Catatan: Jika masih ada tugas klien yang melewati tenggat, otomatisasi akan menyesuaikan
			status kembali ke Terhambat Klien (kecuali Churned).
		</p>
	</div>

	<div class="space-y-1.5">
		<Label for="account-manager">Account Manager</Label>
		<Select
			id="account-manager"
			name="accountManagerId"
			items={managerItems}
			bind:value={selectedManagerId}
		/>
	</div>
</FormDialog>
