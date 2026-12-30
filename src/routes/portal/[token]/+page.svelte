<script lang="ts">
	import PortalSection from '#lib/sections/portal/[token]/PortalSection.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Portal Klien — {data.account.organizationName} | RELAY</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<PortalSection {data} />
