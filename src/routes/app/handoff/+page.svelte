<script lang="ts">
	import type { PageProps } from './$types';
	import HandoffSection from '#lib/sections/handoff/HandoffSection.svelte';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Handoff Brief — RELAY</title>
</svelte:head>

<HandoffSection {data} />
