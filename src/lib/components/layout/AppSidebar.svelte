<script module lang="ts">
	import type { Component, ComponentProps } from 'svelte';
	import type { XIcon as IconShape } from 'phosphor-svelte';
	import type { UserRole } from '#lib/shared/enums.ts';

	export type AppNavItem = {
		label: string;
		href: string;
		icon: Component<ComponentProps<typeof IconShape>>;
		badge?: number | string | null;
	};

	export type AppShellUser = {
		name: string;
		email: string;
		role: UserRole;
		image?: string | null;
	};
</script>

<script lang="ts">
	import { page } from '$app/state';
	import { Dialog as BitsDialog } from 'bits-ui';
	import { XIcon } from 'phosphor-svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import BrandLogo from '#lib/components/ui/BrandLogo.svelte';
	import { roleBadgeTones, roleLabels } from '#lib/shared/labels.ts';

	let {
		navItems,
		user,
		onNavigate
	}: {
		navItems: AppNavItem[];
		user: AppShellUser;
		onNavigate?: () => void;
	} = $props();

	function isActive(href: string, pathname: string): boolean {
		if (href === '/app') return pathname === '/app';
		return pathname === href || pathname.startsWith(`${href}/`);
	}
</script>

<div class="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 px-5">
	<a href="/app" aria-label="RELAY Dashboard" class="rounded-md" onclick={onNavigate}>
		<BrandLogo />
	</a>
	{#if onNavigate}
		<BitsDialog.Close
			aria-label="Tutup menu navigasi"
			class="inline-flex size-9 cursor-pointer items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-brand-slate lg:hidden"
		>
			<XIcon class="size-4" weight="bold" aria-hidden="true" />
		</BitsDialog.Close>
	{/if}
</div>

<nav aria-label="Navigasi aplikasi" class="flex-1 overflow-y-auto px-3 py-4">
	<ul class="flex flex-col gap-1">
		{#each navItems as item (item.href)}
			{@const active = isActive(item.href, page.url.pathname)}
			{@const Icon = item.icon}
			<li>
				<a
					href={item.href}
					aria-current={active ? 'page' : undefined}
					onclick={onNavigate}
					class={[
						'flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors',
						active
							? 'bg-blue-50 text-brand-blue'
							: 'text-slate-600 hover:bg-slate-100 hover:text-brand-slate'
					]}
				>
					<Icon
						class={['size-5 shrink-0', active ? 'text-brand-blue' : 'text-slate-500']}
						weight={active ? 'fill' : 'regular'}
						aria-hidden="true"
					/>
					<span class="min-w-0 flex-1 truncate">{item.label}</span>
					{#if item.badge != null && item.badge !== ''}
						<span
							class={[
								'inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-none font-bold tabular-nums',
								active ? 'bg-brand-blue text-white' : 'bg-slate-200/80 text-slate-700'
							]}
						>
							{item.badge}
						</span>
					{/if}
				</a>
			</li>
		{/each}
	</ul>
</nav>

<div class="shrink-0 border-t border-slate-200/80 p-3">
	<div class="rounded-xl border border-slate-200/80 bg-brand-surface/80 p-3">
		<Badge tone={roleBadgeTones[user.role]} dot>
			{roleLabels[user.role]}
		</Badge>
		<p class="mt-2 truncate text-xs font-medium text-slate-600">{user.email}</p>
	</div>
</div>
