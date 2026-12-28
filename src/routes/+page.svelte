<script lang="ts">
	import CtaBannerSection from '#lib/sections/landing/CtaBannerSection.svelte';
	import DomainsSection from '#lib/sections/landing/DomainsSection.svelte';
	import HandoffGateSection from '#lib/sections/landing/HandoffGateSection.svelte';
	import HeroSection from '#lib/sections/landing/HeroSection.svelte';
	import LandingFooter from '#lib/sections/landing/LandingFooter.svelte';
	import LandingNavbar from '#lib/sections/landing/LandingNavbar.svelte';
	import ProblemsSection from '#lib/sections/landing/ProblemsSection.svelte';
	import SectorsSection from '#lib/sections/landing/SectorsSection.svelte';
</script>

<svelte:head>
	<title>RELAY - Revenue-to-Onboarding CRM</title>
	<meta
		name="description"
		content="Satukan pipeline penjualan, Handoff Gate, Client Portal, dan kesehatan akun klien B2B dalam satu platform RELAY."
	/>
</svelte:head>

<LandingNavbar />

<main id="main-content" tabindex="-1">
	<HeroSection />
	<ProblemsSection />
	<HandoffGateSection />
	<DomainsSection />
	<SectorsSection />
	<CtaBannerSection />
</main>

<LandingFooter />
