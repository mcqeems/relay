<script lang="ts">
	import './layout.css';
	import type { LayoutProps } from './$types';
	import { Toaster } from 'svelte-sonner';

	let { children }: LayoutProps = $props();
</script>

<Toaster duration={5000} toastOptions={{ class: 'pointer-events-auto' }} expand={true} />
{@render children()}
