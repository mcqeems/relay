<script lang="ts">
	import PipelineBoardSection from '#lib/sections/pipeline/PipelineBoardSection.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head>
	<title>Pipeline &amp; Deal Engine — RELAY</title>
</svelte:head>

<PipelineBoardSection
	currentUserId={data.user.id}
	canEdit={data.canEdit}
	stages={data.stages}
	packages={data.packages}
	users={data.users}
	orgs={data.orgs}
	contacts={data.contacts}
	leads={data.leads}
	deals={data.deals}
	{form}
/>
