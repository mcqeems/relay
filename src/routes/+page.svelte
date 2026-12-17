<script lang="ts">
	import Footer from '#lib/components/layout/Footer.svelte';
	import Navbar from '#lib/components/layout/Navbar.svelte';
	import CtaBannerSection from '#lib/sections/CtaBannerSection.svelte';
	import DomainsSection from '#lib/sections/DomainsSection.svelte';
	import HandoffGateSection from '#lib/sections/HandoffGateSection.svelte';
	import HeroSection from '#lib/sections/HeroSection.svelte';
	import ProblemsSection from '#lib/sections/ProblemsSection.svelte';
	import SectorsSection from '#lib/sections/SectorsSection.svelte';
	import VisibilitySection from '#lib/sections/VisibilitySection.svelte';
</script>

<svelte:head>
	<title>RELAY - Revenue-to-Onboarding CRM</title>
	<meta
		name="description"
		content="Satukan pipeline penjualan, Handoff Gate, Client Portal, dan kesehatan akun klien B2B dalam satu platform RELAY."
	/>
</svelte:head>

<Navbar />

<main id="main-content" tabindex="-1">
	<HeroSection />
	<ProblemsSection />
	<HandoffGateSection />
	<DomainsSection />
	<!-- <VisibilitySection /> -->
	<SectorsSection />
	<CtaBannerSection />
</main>

<Footer />
