<script lang="ts">
	import type { PageProps } from './$types';
	import HandoffQueueSection from '#lib/sections/handoff/HandoffQueueSection.svelte';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Handoff Brief — RELAY</title>
</svelte:head>

<HandoffQueueSection {data} />
