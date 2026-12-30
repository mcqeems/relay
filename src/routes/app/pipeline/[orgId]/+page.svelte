<script lang="ts">
	import OrganizationPipelineSection from '#lib/sections/pipeline/[orgId]/OrganizationPipelineSection.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.organization.name} — Pipeline — RELAY</title>
</svelte:head>

<OrganizationPipelineSection
	currentUserId={data.user.id}
	canEdit={data.canEdit}
	organization={data.organization}
	stats={data.stats}
	stages={data.stages}
	packages={data.packages}
	users={data.users}
	contacts={data.contacts}
	deals={data.deals}
/>
