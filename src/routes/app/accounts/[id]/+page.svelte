<script lang="ts">
	import AccountSection from '#lib/sections/accounts/[id]/AccountSection.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.organization.name} — Akun Klien · RELAY</title>
</svelte:head>

<AccountSection {data} />
