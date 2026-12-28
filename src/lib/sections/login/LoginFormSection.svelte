<script lang="ts">
	import { enhance } from '$app/forms';
	import { ArrowRight, CircleNotch } from 'phosphor-svelte';
	import AuthShell from '#lib/components/layout/AuthShell.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import PasswordInput from '#lib/components/ui/PasswordInput.svelte';
	import { toastActionResult } from '#lib/toast.ts';

	type LoginFormState = { email?: string; message?: string } | null;

	let { form }: { form: LoginFormState } = $props();
	let submitting = $state(false);
</script>

<AuthShell
	eyebrow="Masuk Akun"
	title="Selamat datang kembali"
	subtitle="Masuk ke ruang kerja RELAY untuk melanjutkan alur handoff tim Anda."
>
	<form
		method="post"
		class="space-y-4"
		use:enhance={() => {
			submitting = true;
			return async ({ result, update }) => {
				toastActionResult(result, {
					redirectMessage: 'Berhasil masuk ke RELAY.',
					errorFallback: 'Email atau kata sandi salah.'
				});
				await update({ reset: result.type !== 'failure' });
				submitting = false;
			};
		}}
	>
		<div class="space-y-1.5">
			<Label for="email">Email</Label>
			<Input
				id="email"
				name="email"
				type="email"
				value={form?.email ?? ''}
				placeholder="nama@perusahaan.com"
				autocomplete="username"
				spellcheck="false"
				autocorrect="off"
				autocapitalize="none"
				enterkeyhint="next"
				required
			/>
		</div>

		<div class="space-y-1.5">
			<Label for="password">Kata sandi</Label>
			<PasswordInput
				id="password"
				name="password"
				placeholder="Masukkan kata sandi"
				autocomplete="current-password"
				enterkeyhint="done"
				required
			/>
		</div>

		<Button type="submit" fullWidth disabled={submitting} class="mt-2" variant="blue">
			{#if submitting}
				<CircleNotch class="size-4 animate-spin" aria-hidden="true" />
				<span>Memproses...</span>
			{:else}
				<span>Masuk ke RELAY</span>
				<ArrowRight class="size-4" weight="bold" aria-hidden="true" />
			{/if}
		</Button>
	</form>

	{#snippet footer()}
		Belum punya akun?
		<a href="/register" class="font-semibold text-brand-blue underline-offset-4 hover:underline">
			Daftar
		</a>
	{/snippet}
</AuthShell>
