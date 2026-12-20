<script lang="ts">
	import { CheckCircleIcon, WarningCircleIcon } from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Tabs, { TabsContent, type TabItem } from '#lib/components/ui/Tabs.svelte';
	import PackagesSettingsSection, {
		type ServicePackageRow
	} from '#lib/sections/settings/PackagesSettingsSection.svelte';
	import SlaSettingsSection, {
		type SlaPolicyRow
	} from '#lib/sections/settings/SlaSettingsSection.svelte';
	import StagesSettingsSection, {
		type StageRow
	} from '#lib/sections/settings/StagesSettingsSection.svelte';
	import UsersSettingsSection, {
		type UserSettingsRow
	} from '#lib/sections/settings/UsersSettingsSection.svelte';

	export type SettingsData = {
		currentUserId: string;
		stages: StageRow[];
		packages: ServicePackageRow[];
		slaPolicy: SlaPolicyRow;
		users: UserSettingsRow[];
	};

	export type SettingsActionData = {
		action?: string;
		ok?: boolean;
		message?: string;
	} | null;

	let { data, form }: { data: SettingsData; form?: SettingsActionData } = $props();

	let activeTab = $state('stages');

	const tabs = $derived<TabItem[]>([
		{ value: 'stages', label: 'Tahapan Pipeline', badge: data.stages.length },
		{ value: 'packages', label: 'Paket Layanan', badge: data.packages.length },
		{ value: 'sla', label: 'Kebijakan SLA' },
		{ value: 'users', label: 'Tim & Peran', badge: data.users.length }
	]);
</script>

<div class="space-y-6">
	<div class="space-y-1.5">
		<div class="flex flex-wrap items-center gap-2.5">
			<h1 class="text-2xl font-extrabold tracking-tight text-brand-slate sm:text-3xl">
				Pengaturan Sistem
			</h1>
			<Badge tone="indigo" dot>Admin Ops</Badge>
		</div>
		<p class="max-w-2xl text-sm leading-relaxed text-slate-600">
			Konfigurasi tahapan pipeline, paket layanan & template tugas onboarding, kebijakan SLA, serta
			peran pengguna internal RELAY.
		</p>
	</div>

	{#if form?.message}
		{#if form.ok}
			<div
				role="status"
				class="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
			>
				<CheckCircleIcon
					class="mt-0.5 size-5 shrink-0 text-emerald-600"
					weight="fill"
					aria-hidden="true"
				/>
				<p class="font-medium">{form.message}</p>
			</div>
		{:else}
			<div
				role="alert"
				class="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
			>
				<WarningCircleIcon
					class="mt-0.5 size-5 shrink-0 text-rose-600"
					weight="fill"
					aria-hidden="true"
				/>
				<p class="font-medium">{form.message}</p>
			</div>
		{/if}
	{/if}

	<Tabs items={tabs} bind:value={activeTab} class="space-y-5">
		<TabsContent value="stages" class="focus:outline-none">
			<StagesSettingsSection stages={data.stages} />
		</TabsContent>

		<TabsContent value="packages" class="focus:outline-none">
			<PackagesSettingsSection packages={data.packages} />
		</TabsContent>

		<TabsContent value="sla" class="focus:outline-none">
			<SlaSettingsSection policy={data.slaPolicy} />
		</TabsContent>

		<TabsContent value="users" class="focus:outline-none">
			<UsersSettingsSection users={data.users} currentUserId={data.currentUserId} />
		</TabsContent>
	</Tabs>
</div>
