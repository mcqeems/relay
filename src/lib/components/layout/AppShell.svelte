<script lang="ts">
	import type { Component, Snippet } from 'svelte';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { Dialog as BitsDialog } from 'bits-ui';
	import { CaretDownIcon, HouseIcon, ListIcon, SignOutIcon, XIcon } from 'phosphor-svelte';
	import Avatar from '#lib/components/ui/Avatar.svelte';
	import Badge, { type BadgeTone } from '#lib/components/ui/Badge.svelte';
	import BrandLogo from '#lib/components/ui/BrandLogo.svelte';
	import DropdownMenu, {
		DropdownMenuItem,
		DropdownMenuSeparator,
		menuItemClass,
		menuItemDangerClass,
		menuSeparatorClass
	} from '#lib/components/ui/DropdownMenu.svelte';
	import { roleLabels, type RelayRole } from '#lib/format.ts';
	import { toastActionResult } from '#lib/toast.ts';

	export type AppNavItem = {
		label: string;
		href: string;
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		icon: Component<any>;
		badge?: number | string | null;
	};

	export type AppShellUser = {
		name: string;
		email: string;
		role: RelayRole;
		image?: string | null;
	};

	const roleBadgeTones: Record<RelayRole, BadgeTone> = {
		sales: 'teal',
		am: 'blue',
		admin: 'indigo'
	};

	const roleTextClasses: Record<RelayRole, { text: string; dot: string }> = {
		sales: { text: 'text-teal-800', dot: 'bg-brand-teal' },
		am: { text: 'text-blue-800', dot: 'bg-brand-blue' },
		admin: { text: 'text-violet-800', dot: 'bg-brand-indigo' }
	};

	let {
		navItems,
		user,
		title,
		children
	}: {
		navItems: AppNavItem[];
		user: AppShellUser;
		title?: string;
		children: Snippet;
	} = $props();

	let mobileOpen = $state(false);

	function isActive(href: string, pathname: string): boolean {
		if (href === '/app') return pathname === '/app';
		return pathname === href || pathname.startsWith(`${href}/`);
	}
</script>

{#snippet sidebarBody(onNavigate?: () => void)}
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
						].join(' ')}
					>
						<Icon
							class={['size-5 shrink-0', active ? 'text-brand-blue' : 'text-slate-500'].join(' ')}
							weight={active ? 'fill' : 'regular'}
							aria-hidden="true"
						/>
						<span class="min-w-0 flex-1 truncate">{item.label}</span>
						{#if item.badge !== undefined && item.badge !== null && item.badge !== ''}
							<span
								class={[
									'inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-none font-bold tabular-nums',
									active ? 'bg-brand-blue text-white' : 'bg-slate-200/80 text-slate-700'
								].join(' ')}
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
			<div class="flex items-center justify-between gap-2">
				<span
					class={[
						'inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap',
						roleTextClasses[user.role].text
					].join(' ')}
				>
					<span
						class={['size-1.5 shrink-0 rounded-full', roleTextClasses[user.role].dot].join(' ')}
						aria-hidden="true"
					></span>
					{roleLabels[user.role]}
				</span>
			</div>
			<p class="mt-2 truncate text-xs font-medium text-slate-600">{user.email}</p>
		</div>
	</div>
{/snippet}

<div class="min-h-dvh bg-brand-surface lg:flex">
	<aside
		class="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200/80 lg:bg-white"
	>
		{@render sidebarBody()}
	</aside>

	<BitsDialog.Root bind:open={mobileOpen}>
		<BitsDialog.Portal>
			<BitsDialog.Overlay
				class="fixed inset-0 z-50 bg-brand-ink/45 backdrop-blur-[2px] lg:hidden"
			/>
			<BitsDialog.Content
				class="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[calc(100%-3rem)] flex-col border-r border-slate-200/80 bg-white shadow-2xl lg:hidden"
			>
				<BitsDialog.Title class="sr-only">Menu navigasi</BitsDialog.Title>
				{@render sidebarBody(() => (mobileOpen = false))}
			</BitsDialog.Content>
		</BitsDialog.Portal>
	</BitsDialog.Root>

	<div class="flex min-h-dvh min-w-0 flex-1 flex-col lg:pl-64">
		<header
			class="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8"
		>
			<div class="flex min-w-0 items-center gap-3">
				<button
					type="button"
					aria-label="Buka menu navigasi"
					onclick={() => (mobileOpen = true)}
					class="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 text-brand-slate transition-colors hover:bg-slate-100 lg:hidden"
				>
					<ListIcon class="size-5" weight="bold" aria-hidden="true" />
				</button>
				{#if title}
					<span class="truncate text-sm font-bold text-brand-slate sm:text-base">{title}</span>
				{/if}
			</div>

			<div class="flex shrink-0 items-center gap-2 sm:gap-3">
				<DropdownMenu
					align="end"
					ariaLabel="Menu akun"
					triggerClass="inline-flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white py-1 pr-2.5 pl-1 hover:bg-slate-50"
				>
					{#snippet trigger()}
						<Avatar name={user.name} src={user.image} size="sm" />
						<span class="hidden max-w-36 truncate text-sm font-semibold text-brand-slate sm:inline">
							{user.name}
						</span>
						<CaretDownIcon class="size-3.5 text-slate-500" weight="bold" aria-hidden="true" />
					{/snippet}

					<div class="px-3 py-2">
						<p class="truncate text-sm font-bold text-brand-slate">{user.name}</p>
						<p class="truncate text-xs text-slate-500">{user.email}</p>
						<div class="mt-2">
							<Badge tone={roleBadgeTones[user.role]} dot>
								{roleLabels[user.role]}
							</Badge>
						</div>
					</div>
					<DropdownMenuSeparator class={menuSeparatorClass} />
					<DropdownMenuItem>
						{#snippet child({ props })}
							<a href="/" {...props} class={menuItemClass}>
								<HouseIcon class="size-4 text-slate-500" aria-hidden="true" />
								<span>Beranda</span>
							</a>
						{/snippet}
					</DropdownMenuItem>
					<form
						method="post"
						action="/app?/signOut"
						use:enhance={() => {
							return async ({ result, update }) => {
								toastActionResult(result, {
									redirectMessage: 'Berhasil keluar dari akun.',
									errorFallback: 'Gagal keluar dari akun.'
								});
								await update();
							};
						}}
					>
						<DropdownMenuItem closeOnSelect={false}>
							{#snippet child({ props })}
								<button type="submit" {...props} class={menuItemDangerClass}>
									<SignOutIcon class="size-4" aria-hidden="true" />
									<span>Keluar</span>
								</button>
							{/snippet}
						</DropdownMenuItem>
					</form>
				</DropdownMenu>
			</div>
		</header>

		<main class="flex-1 p-4 sm:p-6 lg:p-8">
			<div class="mx-auto max-w-7xl">
				{@render children()}
			</div>
		</main>
	</div>
</div>
