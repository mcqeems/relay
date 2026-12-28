<script module lang="ts">
	export type { AppNavItem, AppShellUser } from './AppSidebar.svelte';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Dialog as BitsDialog } from 'bits-ui';
	import { ListIcon } from 'phosphor-svelte';
	import AppSidebar, { type AppNavItem, type AppShellUser } from './AppSidebar.svelte';
	import AppUserMenu from './AppUserMenu.svelte';

	let {
		navItems,
		user,
		children
	}: {
		navItems: AppNavItem[];
		user: AppShellUser;
		children: Snippet;
	} = $props();

	let mobileOpen = $state(false);
</script>

<div class="min-h-dvh bg-brand-surface lg:flex">
	<aside
		class="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200/80 lg:bg-white"
	>
		<AppSidebar {navItems} {user} />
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
				<AppSidebar {navItems} {user} onNavigate={() => (mobileOpen = false)} />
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
			</div>

			<div class="flex shrink-0 items-center gap-2 sm:gap-3">
				<AppUserMenu {user} />
			</div>
		</header>

		<main class="flex-1 p-4 sm:p-6 lg:p-8">
			<div class="mx-auto max-w-7xl">
				{@render children()}
			</div>
		</main>
	</div>
</div>
