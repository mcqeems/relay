<script lang="ts">
	import type { PageProps } from './$types';
	import OnboardingSection from '#lib/sections/onboarding/OnboardingSection.svelte';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Antrean Onboarding &amp; Akun — RELAY</title>
</svelte:head>

<OnboardingSection {data} />
