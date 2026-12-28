<script lang="ts">
	import type { PageProps } from './$types';
	import DashboardSection from '#lib/sections/dashboard/DashboardSection.svelte';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Ringkasan — RELAY</title>
</svelte:head>

<DashboardSection {data} />
