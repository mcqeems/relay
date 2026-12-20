<script lang="ts">
	import LoginFormSection from '#lib/sections/login/LoginFormSection.svelte';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
</script>

<svelte:head>
	<title>Masuk — RELAY</title>
</svelte:head>

<LoginFormSection {form} />
