<script lang="ts">
	import ClientPortalSection from '#lib/sections/portal/ClientPortalSection.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head>
	<title>Portal Klien — {data.account.organizationName} | RELAY</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<ClientPortalSection {data} {form} />
