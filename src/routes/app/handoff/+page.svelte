<script lang="ts">
	import HandoffQueueSection from '#lib/sections/handoff/HandoffQueueSection.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head>
	<title>Handoff Brief — RELAY</title>
</svelte:head>

<HandoffQueueSection
	user={data.user}
	slaPolicy={data.slaPolicy}
	items={data.items}
	packages={data.packages}
	accountManagers={data.accountManagers}
	{form}
/>
