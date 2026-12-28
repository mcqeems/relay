<script lang="ts">
	import ClientPortalSection from '#lib/sections/portal/ClientPortalSection.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Portal Klien — {data.account.organizationName} | RELAY</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<ClientPortalSection {data} />
