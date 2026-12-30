<script lang="ts">
	import { enhance } from '$app/forms';
	import { FloppyDiskIcon, ShieldCheckIcon } from 'phosphor-svelte';
	import Avatar from '#lib/components/ui/Avatar.svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import { userRoleValues, type UserRole } from '#lib/shared/enums.ts';
	import { formatDateId } from '#lib/shared/format.ts';
	import { enhanceWithToast } from '#lib/shared/forms.ts';
	import { roleBadgeTones, roleLabels } from '#lib/shared/labels.ts';
	import type { UserSettingsRow } from '../types.ts';

	const roleItems: SelectItem[] = userRoleValues.map((value) => ({
		value,
		label: roleLabels[value]
	}));

	let {
		users,
		currentUserId
	}: {
		users: UserSettingsRow[];
		currentUserId: string;
	} = $props();

	let draftRoleOverrides = $state.raw<Record<string, UserRole>>({});
	let savingUserId = $state<string | null>(null);

	const adminCount = $derived(users.filter((member) => member.role === 'admin').length);

	function clearRoleOverride(userId: string) {
		const next = { ...draftRoleOverrides };
		delete next[userId];
		draftRoleOverrides = next;
	}
</script>

<Card class="overflow-hidden shadow-sm">
	<div class="border-b border-slate-200/80 px-6 py-5">
		<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
			<div>
				<h2 class="text-lg font-extrabold text-brand-slate">Tim &amp; Peran</h2>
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
					{#each users as member (member.id)}
						{@const isSelf = member.id === currentUserId}
						{@const draftRole = draftRoleOverrides[member.id] ?? member.role}
						{@const dirty = draftRole !== member.role}
						<tr class="hover:bg-slate-50/70">
							<td class="px-6 py-4">
								<div class="flex items-center gap-3">
									<Avatar name={member.name} src={member.image} size="md" />
									<div class="min-w-0">
										<div class="flex items-center gap-2">
											<p class="truncate font-bold text-brand-slate">{member.name}</p>
											{#if isSelf}
												<Badge tone="neutral">Anda</Badge>
											{/if}
										</div>
										<p class="truncate text-xs text-slate-500">{member.email}</p>
									</div>
								</div>
							</td>
							<td class="px-4 py-4">
								<Badge tone={roleBadgeTones[member.role]} dot>{roleLabels[member.role]}</Badge>
							</td>
							<td class="px-4 py-4 text-xs text-slate-600">{formatDateId(member.createdAt)}</td>
							<td class="px-6 py-4">
								<form
									method="post"
									action="?/updateUserRole"
									class="flex items-center justify-end gap-2"
									use:enhance={enhanceWithToast({
										setPending: (pending) => (savingUserId = pending ? member.id : null),
										errorFallback: 'Gagal memperbarui peran pengguna.',
										onSuccess: () => clearRoleOverride(member.id)
									})}
								>
									<input type="hidden" name="userId" value={member.id} />
									<div class="w-44 text-left">
										<Select
											name="role"
											items={roleItems}
											value={draftRole}
											onValueChange={(nextRole) => {
												draftRoleOverrides = {
													...draftRoleOverrides,
													[member.id]: nextRole as UserRole
												};
											}}
											class="min-h-9 text-sm"
										/>
									</div>
									<Button
										type="submit"
										variant="outline"
										size="sm"
										class="min-h-9 px-3"
										loading={savingUserId === member.id}
										disabled={!dirty}
									>
										{#if savingUserId !== member.id}
											<FloppyDiskIcon class="size-4" aria-hidden="true" />
										{/if}
										<span>{savingUserId === member.id ? 'Menyimpan…' : 'Simpan'}</span>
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
