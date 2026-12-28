<script lang="ts">
	import type { PageData } from './$types';
	import SettingsSection from '#lib/sections/settings/SettingsSection.svelte';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Pengaturan — RELAY</title>
</svelte:head>

<SettingsSection {data} />
