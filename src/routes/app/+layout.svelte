<script lang="ts">
	import {
		ChartLineUpIcon,
		GearSixIcon,
		HandshakeIcon,
		KanbanIcon,
		RocketLaunchIcon
	} from 'phosphor-svelte';
	import AppShell, { type AppNavItem } from '#lib/components/layout/AppShell.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const navItems = $derived.by<AppNavItem[]>(() => {
		const items: AppNavItem[] = [
			{
				label: 'Dashboard',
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
				label: 'Settings',
				href: '/app/settings',
				icon: GearSixIcon
			});
		}

		return items;
	});
</script>

<AppShell {navItems} user={data.user}>
	{@render children()}
</AppShell>
