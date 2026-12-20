<script lang="ts">
	import OnboardingQueueSection from '#lib/sections/onboarding/OnboardingQueueSection.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Antrian Onboarding &amp; Akun — RELAY</title>
</svelte:head>

<OnboardingQueueSection
	accounts={data.accounts}
	counts={data.counts}
	canEdit={data.canEdit}
	automations={data.automations}
/>
