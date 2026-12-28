<script lang="ts">
	import RegisterFormSection from '#lib/sections/auth/RegisterFormSection.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Daftar — RELAY</title>
</svelte:head>

<RegisterFormSection {form} />
