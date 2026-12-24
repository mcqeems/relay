<script lang="ts">
	import PipelineOverviewSection from '#lib/sections/pipeline/PipelineOverviewSection.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head>
	<title>Pipeline &amp; Deal Engine — RELAY</title>
</svelte:head>

<PipelineOverviewSection
	currentUserId={data.user.id}
	canEdit={data.canEdit}
	stages={data.stages}
	packages={data.packages}
	users={data.users}
	orgs={data.orgs}
	orgSummaries={data.orgSummaries}
	overviewStats={data.overviewStats}
	leads={data.leads}
	{form}
/>
