<script lang="ts">
	import AccountDetailSection from '#lib/sections/accounts/AccountDetailSection.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>{data.organization.name} — Akun Klien · RELAY</title>
</svelte:head>

<AccountDetailSection {data} />
