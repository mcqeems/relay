<script lang="ts">
	import LoginFormSection from '#lib/sections/auth/LoginFormSection.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Masuk — RELAY</title>
</svelte:head>

<LoginFormSection {form} />
