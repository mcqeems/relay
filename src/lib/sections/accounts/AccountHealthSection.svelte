<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		ChatCircleDotsIcon,
		CheckCircleIcon,
		EnvelopeSimpleIcon,
		HeartbeatIcon,
		PhoneIcon,
		PlusIcon,
		TrashIcon,
		UsersThreeIcon,
		WarningCircleIcon,
		WarningIcon
	} from 'phosphor-svelte';
	import Avatar from '#lib/components/ui/Avatar.svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import Select, { type SelectItem } from '#lib/components/ui/Select.svelte';
	import Textarea from '#lib/components/ui/Textarea.svelte';
	import { formatDateId } from '#lib/format.ts';
	import {
		channelLabels,
		healthStatusLabels,
		healthStatusTones,
		sentimentLabels,
		sentimentTones,
		type AccountRowData,
		type ActionFeedback,
		type SlaPolicySummary,
		type TouchpointChannel,
		type TouchpointRow
	} from './types.ts';

	let {
		account,
		touchpoints,
		slaPolicy,
		canEdit,
		form
	}: {
		account: AccountRowData;
		touchpoints: TouchpointRow[];
		slaPolicy: SlaPolicySummary;
		canEdit: boolean;
		form: ActionFeedback;
	} = $props();

	let channel = $state('call');
	let sentiment = $state('positive');
	let summary = $state('');
	let occurredAt = $state('');
	let submitting = $state(false);
	let deletingId = $state<number | null>(null);

	const healthFeedback = $derived(form?.scope === 'health' ? form : null);

	const channelItems: SelectItem[] = [
		{ value: 'call', label: 'Telepon' },
		{ value: 'meeting', label: 'Rapat' },
		{ value: 'chat', label: 'Chat / WhatsApp' },
		{ value: 'email', label: 'Email' }
	];

	const sentimentItems: SelectItem[] = [
		{ value: 'positive', label: 'Positif' },
		{ value: 'neutral', label: 'Netral' },
		{ value: 'negative', label: 'Negatif' }
	];

	function channelIcon(ch: TouchpointChannel) {
		if (ch === 'call') return PhoneIcon;
		if (ch === 'meeting') return UsersThreeIcon;
		if (ch === 'email') return EnvelopeSimpleIcon;
		return ChatCircleDotsIcon;
	}

	function formatDateTimeId(value: Date): string {
		const date = value instanceof Date ? value : new Date(value);
		if (Number.isNaN(date.getTime())) return '-';
		return new Intl.DateTimeFormat('id-ID', {
			day: 'numeric',
			month: 'short',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		}).format(date);
	}
</script>

<div class="space-y-5">
	{#if healthFeedback?.message}
		<div
			role={healthFeedback.ok ? 'status' : 'alert'}
			class={[
				'flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm',
				healthFeedback.ok
					? 'border-emerald-200 bg-emerald-50 text-emerald-900'
					: 'border-rose-200 bg-rose-50 text-rose-800'
			].join(' ')}
		>
			{#if healthFeedback.ok}
				<CheckCircleIcon
					class="mt-0.5 size-4 shrink-0 text-emerald-600"
					weight="fill"
					aria-hidden="true"
				/>
			{:else}
				<WarningCircleIcon
					class="mt-0.5 size-4 shrink-0 text-rose-600"
					weight="fill"
					aria-hidden="true"
				/>
			{/if}
			<span>{healthFeedback.message}</span>
		</div>
	{/if}

	<!-- Health Radar Banner -->
	<div
		class={[
			'rounded-2xl border p-5 shadow-sm',
			account.healthStatus === 'red'
				? 'border-rose-200 bg-rose-50/80 text-rose-950'
				: account.healthStatus === 'yellow'
					? 'border-amber-200 bg-amber-50/80 text-amber-950'
					: 'border-emerald-200 bg-emerald-50/80 text-emerald-950'
		].join(' ')}
	>
		<div class="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
			<div class="flex items-start gap-3">
				<span
					class={[
						'flex size-11 shrink-0 items-center justify-center rounded-xl',
						account.healthStatus === 'red'
							? 'bg-rose-100 text-rose-700'
							: account.healthStatus === 'yellow'
								? 'bg-amber-100 text-amber-700'
								: 'bg-emerald-100 text-emerald-700'
					].join(' ')}
				>
					{#if account.healthStatus === 'red'}
						<WarningCircleIcon class="size-6" weight="fill" aria-hidden="true" />
					{:else if account.healthStatus === 'yellow'}
						<WarningIcon class="size-6" weight="fill" aria-hidden="true" />
					{:else}
						<HeartbeatIcon class="size-6" weight="fill" aria-hidden="true" />
					{/if}
				</span>

				<div class="space-y-1">
					<div class="flex flex-wrap items-center gap-2">
						<h2 class="text-lg font-extrabold tracking-tight">Radar Kesehatan Akun</h2>
						<Badge tone={healthStatusTones[account.healthStatus]} dot>
							{healthStatusLabels[account.healthStatus]}
						</Badge>
					</div>
					<p class="text-sm font-medium">
						{account.healthReason ?? 'Aktivitas dan onboarding berjalan normal.'}
					</p>
				</div>
			</div>

			<div
				class="rounded-xl bg-white/75 p-3 text-xs leading-relaxed text-slate-700 ring-1 ring-black/5 md:max-w-sm"
			>
				<p class="font-bold text-brand-slate">Aturan Penilaian Otomatis</p>
				<ul class="mt-1 list-disc space-y-0.5 pl-4">
					<li>
						<strong>Merah:</strong> blocker aktif &gt; 3 hari, sentimen negatif 30 hari terakhir,
						atau kontrak H-{slaPolicy.renewalWindowDays} tanpa interaksi &ge; {slaPolicy.inactivityHealthDays}
						hari.
					</li>
					<li>
						<strong>Kuning:</strong> blocker aktif, tugas melewati tenggat, atau tidak ada interaksi
						&ge; {slaPolicy.inactivityHealthDays} hari.
					</li>
					<li><strong>Hijau:</strong> seluruh indikator berjalan normal.</li>
				</ul>
			</div>
		</div>
	</div>

	<div class="grid gap-5 lg:grid-cols-5">
		<!-- Form: Add Touchpoint -->
		<Card class="p-5 lg:col-span-2">
			<h3 class="text-base font-extrabold text-brand-slate">Catat Interaksi (Touchpoint)</h3>
			<p class="mt-1 text-xs text-slate-500">
				Setiap touchpoint langsung memperbarui perhitungan Radar Kesehatan Akun.
			</p>

			{#if !canEdit}
				<p class="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
					Peran Sales hanya dapat membaca riwayat interaksi klien.
				</p>
			{:else}
				<form
					method="post"
					action="?/addTouchpoint"
					class="mt-4 space-y-4"
					use:enhance={() => {
						submitting = true;
						return async ({ result, update }) => {
							await update({ reset: result.type === 'success' });
							submitting = false;
							if (result.type === 'success') {
								channel = 'call';
								sentiment = 'positive';
								summary = '';
								occurredAt = '';
							}
						};
					}}
				>
					<div class="grid gap-3 sm:grid-cols-2">
						<div class="space-y-1.5">
							<Label for="tp-channel">Saluran</Label>
							<Select
								id="tp-channel"
								name="channel"
								items={channelItems}
								bind:value={channel}
								required
							/>
						</div>

						<div class="space-y-1.5">
							<Label for="tp-sentiment">Sentimen</Label>
							<Select
								id="tp-sentiment"
								name="sentiment"
								items={sentimentItems}
								bind:value={sentiment}
								required
							/>
						</div>
					</div>

					<div class="space-y-1.5">
						<Label for="tp-occurred">Waktu Interaksi (Opsional)</Label>
						<Input
							id="tp-occurred"
							name="occurredAt"
							type="datetime-local"
							bind:value={occurredAt}
						/>
						<p class="text-[11px] text-slate-500">Kosongkan untuk menggunakan waktu saat ini.</p>
					</div>

					<div class="space-y-1.5">
						<Label for="tp-summary">Ringkasan Interaksi</Label>
						<Textarea
							id="tp-summary"
							name="summary"
							bind:value={summary}
							rows={4}
							placeholder="Ringkas hasil panggilan, rapat, keluhan, atau komitmen tindak lanjut..."
							maxlength={2000}
							required
						/>
					</div>

					<Button type="submit" variant="blue" fullWidth disabled={submitting}>
						<PlusIcon class="size-4" weight="bold" aria-hidden="true" />
						<span>{submitting ? 'Menyimpan...' : 'Simpan Touchpoint'}</span>
					</Button>
				</form>
			{/if}
		</Card>

		<!-- Chronological Timeline -->
		<Card class="p-5 lg:col-span-3">
			<div class="flex items-center justify-between border-b border-slate-100 pb-3">
				<h3 class="text-base font-extrabold text-brand-slate">Linimasa Interaksi</h3>
				<Badge tone="neutral">{touchpoints.length} catatan</Badge>
			</div>

			{#if touchpoints.length === 0}
				<div class="mt-4">
					<EmptyState
						title="Belum ada touchpoint"
						description="Catat panggilan, rapat kickoff, chat, atau email pertama untuk menjaga kesehatan akun tetap hijau."
					/>
				</div>
			{:else}
				<ol class="mt-5 space-y-4">
					{#each touchpoints as tp (tp.id)}
						{@const Icon = channelIcon(tp.channel)}
						<li
							class="relative flex gap-3 rounded-xl border border-slate-200/80 bg-brand-surface/50 p-4"
						>
							<span
								class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand-blue shadow-xs ring-1 ring-slate-200/80"
							>
								<Icon class="size-4" weight="duotone" aria-hidden="true" />
							</span>

							<div class="min-w-0 flex-1 space-y-2">
								<div class="flex flex-wrap items-center justify-between gap-2">
									<div class="flex flex-wrap items-center gap-2">
										<Badge tone="blue">{channelLabels[tp.channel]}</Badge>
										<Badge tone={sentimentTones[tp.sentiment]} dot>
											{sentimentLabels[tp.sentiment]}
										</Badge>
									</div>

									<div class="flex items-center gap-2">
										<span class="text-xs text-slate-500 tabular-nums">
											{formatDateTimeId(tp.occurredAt)}
										</span>
										{#if canEdit}
											<form
												method="post"
												action="?/deleteTouchpoint"
												use:enhance={() => {
													deletingId = tp.id;
													return async ({ update }) => {
														await update();
														deletingId = null;
													};
												}}
											>
												<input type="hidden" name="touchpointId" value={tp.id} />
												<Button
													type="submit"
													variant="ghost"
													size="sm"
													disabled={deletingId === tp.id}
													aria-label="Hapus touchpoint tanggal {formatDateId(tp.occurredAt)}"
													class="min-h-7 px-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
												>
													<TrashIcon class="size-3.5" aria-hidden="true" />
												</Button>
											</form>
										{/if}
									</div>
								</div>

								<p class="text-sm leading-relaxed whitespace-pre-line text-brand-slate">
									{tp.summary}
								</p>

								<div class="flex items-center gap-2 text-xs text-slate-500">
									<Avatar name={tp.authorName ?? 'Sistem'} size="sm" class="size-5 text-[9px]" />
									<span>
										Dicatat oleh <strong class="text-slate-700">{tp.authorName ?? 'Sistem'}</strong>
									</span>
								</div>
							</div>
						</li>
					{/each}
				</ol>
			{/if}
		</Card>
	</div>
</div>
