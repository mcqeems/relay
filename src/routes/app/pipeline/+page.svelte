<script lang="ts">
	import PipelineSection from '#lib/sections/pipeline/PipelineSection.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Pipeline &amp; Deal Engine — RELAY</title>
</svelte:head>

<PipelineSection
	currentUserId={data.user.id}
	canEdit={data.canEdit}
	stages={data.stages}
	packages={data.packages}
	users={data.users}
	organizations={data.organizations}
	organizationSummaries={data.organizationSummaries}
	overviewStats={data.overviewStats}
	leads={data.leads}
/>
