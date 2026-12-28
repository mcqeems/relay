<script lang="ts">
	import type { PageData } from './$types';
	import DashboardSection from '#lib/sections/dashboard/DashboardSection.svelte';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Ringkasan — RELAY</title>
</svelte:head>

<DashboardSection {data} />
