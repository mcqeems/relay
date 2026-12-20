<script lang="ts">
	import type { ActionData, PageData } from './$types';
	import DashboardSection from '#lib/sections/dashboard/DashboardSection.svelte';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head>
	<title>Ringkasan — RELAY</title>
</svelte:head>

<DashboardSection {data} {form} />
