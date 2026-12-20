<script lang="ts">
	import RegisterFormSection from '#lib/sections/register/RegisterFormSection.svelte';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
</script>

<svelte:head>
	<title>Daftar — RELAY</title>
</svelte:head>

<RegisterFormSection {form} />
