<script lang="ts">
	import RegisterSection from '#lib/sections/register/RegisterSection.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Daftar — RELAY</title>
</svelte:head>

<RegisterSection {form} />
