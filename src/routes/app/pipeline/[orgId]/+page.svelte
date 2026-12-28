<script lang="ts">
	import OrgPipelineSection from '#lib/sections/pipeline/OrgPipelineSection.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>{data.org.name} — Pipeline — RELAY</title>
</svelte:head>

<OrgPipelineSection
	currentUserId={data.user.id}
	canEdit={data.canEdit}
	org={data.org}
	orgStats={data.orgStats}
	stages={data.stages}
	packages={data.packages}
	users={data.users}
	contacts={data.contacts}
	deals={data.deals}
/>
