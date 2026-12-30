<script lang="ts">
	import Tabs, { TabsContent, type TabItem } from '#lib/components/ui/Tabs.svelte';
	import PackagesSettingsSection from './components/PackagesSettingsSection.svelte';
	import SlaSettingsSection from './components/SlaSettingsSection.svelte';
	import StagesSettingsSection from './components/StagesSettingsSection.svelte';
	import UsersSettingsSection from './components/UsersSettingsSection.svelte';
	import type { ServicePackageRow, SlaPolicyRow, StageRow, UserSettingsRow } from './types.ts';

	let {
		currentUserId,
		stages,
		packages,
		slaPolicy,
		users
	}: {
		currentUserId: string;
		stages: StageRow[];
		packages: ServicePackageRow[];
		slaPolicy: SlaPolicyRow | null;
		users: UserSettingsRow[];
	} = $props();

	let activeTab = $state('stages');

	const tabs = $derived<TabItem[]>([
		{ value: 'stages', label: 'Tahapan Pipeline', badge: stages.length },
		{ value: 'packages', label: 'Paket Layanan', badge: packages.length },
		{ value: 'sla', label: 'Kebijakan SLA' },
		{ value: 'users', label: 'Tim & Peran', badge: users.length }
	]);
</script>

<div class="space-y-6">
	<div class="space-y-1.5">
		<h1 class="text-2xl font-extrabold tracking-tight text-brand-slate sm:text-3xl">
			Pengaturan Sistem
		</h1>
		<p class="max-w-2xl text-sm leading-relaxed text-slate-600">
			Konfigurasi tahapan pipeline, paket layanan &amp; template tugas onboarding, kebijakan SLA,
			serta peran pengguna internal RELAY.
		</p>
	</div>

	<Tabs items={tabs} bind:value={activeTab} class="space-y-5">
		<TabsContent value="stages" class="focus:outline-none">
			<StagesSettingsSection {stages} />
		</TabsContent>

		<TabsContent value="packages" class="focus:outline-none">
			<PackagesSettingsSection {packages} />
		</TabsContent>

		<TabsContent value="sla" class="focus:outline-none">
			<SlaSettingsSection policy={slaPolicy} />
		</TabsContent>

		<TabsContent value="users" class="focus:outline-none">
			<UsersSettingsSection {users} {currentUserId} />
		</TabsContent>
	</Tabs>
</div>
