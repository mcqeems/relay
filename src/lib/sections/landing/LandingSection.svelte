<script lang="ts">
	import Lenis from 'lenis';
	import 'lenis/dist/lenis.css';
	import { onMount } from 'svelte';
	import CtaBannerSection from './components/CtaBannerSection.svelte';
	import DomainsSection from './components/DomainsSection.svelte';
	import HandoffGateSection from './components/HandoffGateSection.svelte';
	import HeroSection from './components/HeroSection.svelte';
	import LandingFooter from './components/LandingFooter.svelte';
	import LandingNavbar from './components/LandingNavbar.svelte';
	import ProblemsSection from './components/ProblemsSection.svelte';
	import SectorsSection from './components/SectorsSection.svelte';

	onMount(() => {
		const lenis = new Lenis({
			autoRaf: true,
			lerp: 0.1,
			smoothWheel: true,
			respectReducedMotion: true,
			anchors: { offset: -64 }
		});

		return () => {
			lenis.destroy();
		};
	});
</script>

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
