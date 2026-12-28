<script lang="ts">
	import { enhance } from '$app/forms';
	import { FloppyDiskIcon, ShieldCheckIcon } from 'phosphor-svelte';
	import Avatar from '#lib/components/ui/Avatar.svelte';
	import Badge, { type BadgeTone } from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import { formatDateId, roleLabels, type RelayRole } from '#lib/format.ts';
	import { toastActionResult } from '#lib/toast.ts';

	export type UserSettingsRow = {
		id: string;
		name: string;
		email: string;
		role: RelayRole;
		image: string | null;
		createdAt: string;
	};

	let {
		users,
		currentUserId
	}: {
		users: UserSettingsRow[];
		currentUserId: string;
	} = $props();

	const roleItems: SelectItem[] = [
		{ value: 'sales', label: 'Sales' },
		{ value: 'am', label: 'Account Manager' },
		{ value: 'admin', label: 'Admin Ops' }
	];

	const roleBadgeTones: Record<RelayRole, BadgeTone> = {
		sales: 'teal',
		am: 'blue',
		admin: 'indigo'
	};

	let selectedRoles = $state<Record<string, string>>({});
	let savingUserId = $state<string | null>(null);

	const adminCount = $derived(users.filter((u) => u.role === 'admin').length);

	$effect(() => {
		const next: Record<string, string> = {};
		for (const u of users) {
			next[u.id] = u.role;
		}
		selectedRoles = next;
	});
</script>

<Card class="overflow-hidden shadow-sm">
	<div class="border-b border-slate-200/80 px-6 py-5">
		<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
			<div>
				<h2 class="text-lg font-extrabold text-brand-slate">Tim & Peran</h2>
				<p class="mt-0.5 text-sm text-slate-600">
					Kelola hak akses pengguna internal RELAY. Minimal satu akun Admin Ops harus tetap aktif.
				</p>
			</div>
			<Badge tone="indigo" dot>{adminCount} Admin Ops</Badge>
		</div>

		{#if adminCount <= 1}
			<div
				class="mt-4 flex items-start gap-2.5 rounded-xl border border-blue-200/80 bg-blue-50/70 px-4 py-3 text-xs leading-relaxed text-blue-900"
			>
				<ShieldCheckIcon
					class="mt-0.5 size-4 shrink-0 text-brand-blue"
					weight="fill"
					aria-hidden="true"
				/>
				<p>
					Saat ini hanya ada <strong>1 akun Admin Ops</strong>. Sistem secara otomatis menolak
					penurunan peran admin terakhir agar pengaturan tetap dapat diakses.
				</p>
			</div>
		{/if}
	</div>

	{#if users.length === 0}
		<div class="p-6">
			<EmptyState
				title="Belum ada pengguna terdaftar"
				description="Pengguna yang mendaftar akan tampil di sini."
			/>
		</div>
	{:else}
		<div class="overflow-x-auto">
			<table class="w-full min-w-[700px] border-collapse text-left text-sm">
				<thead
					class="border-b border-slate-200/80 bg-brand-surface/80 text-xs font-bold tracking-[0.05em] text-slate-500 uppercase"
				>
					<tr>
						<th class="px-6 py-3.5">Anggota</th>
						<th class="px-4 py-3.5">Peran Saat Ini</th>
						<th class="px-4 py-3.5">Bergabung</th>
						<th class="px-6 py-3.5 text-right">Ubah Peran</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-slate-200/70">
					{#each users as u (u.id)}
						{@const isSelf = u.id === currentUserId}
						{@const draftRole = selectedRoles[u.id] ?? u.role}
						{@const dirty = draftRole !== u.role}
						<tr class="hover:bg-slate-50/70">
							<td class="px-6 py-4">
								<div class="flex items-center gap-3">
									<Avatar name={u.name} src={u.image} size="md" />
									<div class="min-w-0">
										<div class="flex items-center gap-2">
											<p class="truncate font-bold text-brand-slate">{u.name}</p>
											{#if isSelf}
												<Badge tone="neutral">Anda</Badge>
											{/if}
										</div>
										<p class="truncate text-xs text-slate-500">{u.email}</p>
									</div>
								</div>
							</td>
							<td class="px-4 py-4">
								<Badge tone={roleBadgeTones[u.role]} dot>{roleLabels[u.role]}</Badge>
							</td>
							<td class="px-4 py-4 text-xs text-slate-600">{formatDateId(u.createdAt)}</td>
							<td class="px-6 py-4">
								<form
									method="post"
									action="?/updateUserRole"
									class="flex items-center justify-end gap-2"
									use:enhance={() => {
										savingUserId = u.id;
										return async ({ result, update }) => {
											savingUserId = null;
											toastActionResult(result, {
												errorFallback: 'Gagal memperbarui peran pengguna.'
											});
											await update({ reset: false });
										};
									}}
								>
									<input type="hidden" name="userId" value={u.id} />
									<div class="w-44 text-left">
										<Select
											name="role"
											items={roleItems}
											value={draftRole}
											onValueChange={(next) => {
												selectedRoles = { ...selectedRoles, [u.id]: next };
											}}
											class="min-h-9 text-sm"
										/>
									</div>
									<Button
										type="submit"
										variant="outline"
										size="sm"
										class="min-h-9 px-3"
										disabled={!dirty || savingUserId === u.id}
									>
										<FloppyDiskIcon class="size-4" aria-hidden="true" />
										<span>{savingUserId === u.id ? 'Menyimpan…' : 'Simpan'}</span>
									</Button>
								</form>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</Card>
