<script lang="ts">
	import SettingsSection from '#lib/sections/settings/SettingsSection.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Pengaturan — RELAY</title>
</svelte:head>

<SettingsSection
	currentUserId={data.user.id}
	stages={data.stages}
	packages={data.packages}
	slaPolicy={data.slaPolicy}
	users={data.users}
/>
