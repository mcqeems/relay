<script lang="ts">
	import type { ActionData, PageData } from './$types';
	import SettingsSection from '#lib/sections/settings/SettingsSection.svelte';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head>
	<title>Pengaturan — RELAY</title>
</svelte:head>

<SettingsSection {data} {form} />
