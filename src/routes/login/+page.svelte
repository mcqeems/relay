<script lang="ts">
	import LoginSection from '#lib/sections/login/LoginSection.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Masuk — RELAY</title>
</svelte:head>

<LoginSection {form} />
