<script lang="ts">
	import { ArrowLeftIcon, EyeIcon } from 'phosphor-svelte';
	import Tabs, { TabsContent, type TabItem } from '#lib/components/ui/Tabs.svelte';
	import AccountContractsSection from '#lib/sections/accounts/AccountContractsSection.svelte';
	import AccountHealthSection from '#lib/sections/accounts/AccountHealthSection.svelte';
	import AccountOverviewSection from '#lib/sections/accounts/AccountOverviewSection.svelte';
	import AccountTasksSection from '#lib/sections/accounts/AccountTasksSection.svelte';
	import type { ActionFeedback } from '#lib/sections/accounts/types.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let activeTab = $state('tasks');

	const typedForm = $derived(form as ActionFeedback);
	const activeBlockerCount = $derived(data.blockers.filter((b) => b.isActive).length);
	const openTaskCount = $derived(data.tasks.filter((t) => t.status !== 'approved').length);

	const tabItems = $derived<TabItem[]>([
		{
			value: 'tasks',
			label: 'Tugas & Hambatan',
			badge: activeBlockerCount > 0 ? `${activeBlockerCount} blocker` : openTaskCount
		},
		{
			value: 'health',
			label: 'Kesehatan & Interaksi',
			badge: data.touchpoints.length
		},
		{
			value: 'contracts',
			label: 'Kontrak & Ekspansi',
			badge: data.contracts.length
		}
	]);
</script>

<svelte:head>
	<title>{data.organization.name} — Akun Klien · RELAY</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<a
			href="/app/onboarding"
			class="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-brand-slate"
		>
			<ArrowLeftIcon class="size-4" weight="bold" aria-hidden="true" />
			<span>Kembali ke Antrian Onboarding</span>
		</a>
	</div>

	{#if !data.canEdit}
		<div
			role="status"
			class="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-3 text-sm text-blue-900"
		>
			<EyeIcon class="mt-0.5 size-4 shrink-0 text-brand-blue" weight="bold" aria-hidden="true" />
			<span>
				Mode <strong>hanya baca</strong>. Peran Sales dapat meninjau seluruh informasi akun,
				sementara perubahan data dikelola oleh Account Manager atau Admin Ops.
			</span>
		</div>
	{/if}

	<AccountOverviewSection
		account={data.account}
		organization={data.organization}
		deal={data.deal}
		brief={data.brief}
		pkg={data.pkg}
		accountManager={data.accountManager}
		tasks={data.tasks}
		stakeholders={data.stakeholders}
		managers={data.managers}
		canEdit={data.canEdit}
		form={typedForm}
	/>

	<Tabs items={tabItems} bind:value={activeTab} class="space-y-4">
		<TabsContent value="tasks" class="focus:outline-none">
			<AccountTasksSection
				tasks={data.tasks}
				blockers={data.blockers}
				canEdit={data.canEdit}
				form={typedForm}
			/>
		</TabsContent>

		<TabsContent value="health" class="focus:outline-none">
			<AccountHealthSection
				account={data.account}
				touchpoints={data.touchpoints}
				slaPolicy={data.slaPolicy}
				canEdit={data.canEdit}
				form={typedForm}
			/>
		</TabsContent>

		<TabsContent value="contracts" class="focus:outline-none">
			<AccountContractsSection
				organizationName={data.organization.name}
				contracts={data.contracts}
				renewalWindowDays={data.slaPolicy.renewalWindowDays}
				canEdit={data.canEdit}
				form={typedForm}
			/>
		</TabsContent>
	</Tabs>
</div>
