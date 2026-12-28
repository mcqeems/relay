<script lang="ts">
	import { enhance } from '$app/forms';
	import { CaretDownIcon, HouseIcon, SignOutIcon } from 'phosphor-svelte';
	import Avatar from '#lib/components/ui/Avatar.svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import DropdownMenu, {
		DropdownMenuItem,
		DropdownMenuSeparator,
		menuItemClass,
		menuItemDangerClass,
		menuSeparatorClass
	} from '#lib/components/ui/DropdownMenu.svelte';
	import { enhanceWithToast } from '#lib/shared/forms.ts';
	import { roleBadgeTones, roleLabels } from '#lib/shared/labels.ts';
	import type { AppShellUser } from './AppSidebar.svelte';

	let { user }: { user: AppShellUser } = $props();
</script>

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
		use:enhance={enhanceWithToast({
			redirectMessage: 'Berhasil keluar dari akun.',
			errorFallback: 'Gagal keluar dari akun.'
		})}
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
