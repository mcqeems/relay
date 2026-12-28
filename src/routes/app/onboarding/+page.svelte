<script lang="ts">
	import type { PageProps } from './$types';
	import OnboardingQueueSection from '#lib/sections/onboarding/OnboardingQueueSection.svelte';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Antrean Onboarding &amp; Akun — RELAY</title>
</svelte:head>

<OnboardingQueueSection {data} />
