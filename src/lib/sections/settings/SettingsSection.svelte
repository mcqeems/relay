<script lang="ts">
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

	let { data }: { data: SettingsData } = $props();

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
		</div>
		<p class="max-w-2xl text-sm leading-relaxed text-slate-600">
			Konfigurasi tahapan pipeline, paket layanan & template tugas onboarding, kebijakan SLA, serta
			peran pengguna internal RELAY.
		</p>
	</div>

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
