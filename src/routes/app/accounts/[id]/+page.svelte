<script lang="ts">
	import AccountDetailSection from '#lib/sections/accounts/AccountDetailSection.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.organization.name} — Akun Klien · RELAY</title>
</svelte:head>

<AccountDetailSection {data} />
