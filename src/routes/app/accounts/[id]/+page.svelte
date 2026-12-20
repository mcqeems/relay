<script lang="ts">
	import AccountDetailSection from '#lib/sections/accounts/AccountDetailSection.svelte';
	import type { ActionFeedback } from '#lib/sections/accounts/types.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head>
	<title>{data.organization.name} — Akun Klien · RELAY</title>
</svelte:head>

<AccountDetailSection {data} form={form as ActionFeedback} />
