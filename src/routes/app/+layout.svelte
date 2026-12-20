<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		ChartLineUpIcon,
		GearSixIcon,
		HandshakeIcon,
		KanbanIcon,
		RocketLaunchIcon
	} from 'phosphor-svelte';
	import AppShell, { type AppNavItem } from '#lib/components/layout/AppShell.svelte';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	const navItems = $derived.by<AppNavItem[]>(() => {
		const items: AppNavItem[] = [
			{
				label: 'Ringkasan',
				href: '/app',
				icon: ChartLineUpIcon
			},
			{
				label: 'Pipeline',
				href: '/app/pipeline',
				icon: KanbanIcon
			},
			{
				label: 'Handoff Gate',
				href: '/app/handoff',
				icon: HandshakeIcon,
				badge: data.badges.pendingHandoffs || null
			},
			{
				label: 'Onboarding',
				href: '/app/onboarding',
				icon: RocketLaunchIcon,
				badge: data.badges.blockedAccounts || null
			}
		];

		if (data.user.role === 'admin') {
			items.push({
				label: 'Pengaturan',
				href: '/app/settings',
				icon: GearSixIcon
			});
		}

		return items;
	});
</script>

<AppShell
	{navItems}
	user={{
		name: data.user.name,
		email: data.user.email,
		role: data.user.role,
		image: data.user.image
	}}
>
	{@render children()}
</AppShell>
