<script lang="ts">
	import { enhance } from '$app/forms';
	import { ArrowRight, CircleNotch } from 'phosphor-svelte';
	import AuthShell from '#lib/components/layout/AuthShell.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Label from '#lib/components/ui/Label.svelte';
	import PasswordInput from '#lib/components/ui/PasswordInput.svelte';
	import { toastActionResult } from '#lib/toast.ts';

	type RegisterFormState = { name?: string; email?: string; message?: string } | null;

	let { form }: { form: RegisterFormState } = $props();
	let submitting = $state(false);
</script>

<AuthShell
	eyebrow="Daftar Akun"
	title="Mulai dengan RELAY"
	subtitle="Buat akun untuk menyatukan pipeline sales hingga onboarding klien."
>
	<form
		method="post"
		class="space-y-4"
		use:enhance={() => {
			submitting = true;
			return async ({ result, update }) => {
				toastActionResult(result, {
					redirectMessage: 'Akun berhasil dibuat. Selamat datang di RELAY!',
					errorFallback: 'Pendaftaran gagal.'
				});
				await update({ reset: result.type !== 'failure' });
				submitting = false;
			};
		}}
	>
		<div class="space-y-1.5">
			<Label for="name">Nama lengkap</Label>
			<Input
				id="name"
				name="name"
				type="text"
				value={form?.name ?? ''}
				placeholder="Budi Santoso"
				autocomplete="name"
				enterkeyhint="next"
				required
			/>
		</div>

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
			<p id="password-rules" class="text-xs text-slate-500">Minimal 8 karakter.</p>
			<PasswordInput
				id="password"
				name="password"
				placeholder="Buat kata sandi"
				autocomplete="new-password"
				minlength={8}
				maxlength={128}
				aria-describedby="password-rules"
				enterkeyhint="done"
				required
			/>
		</div>

		<Button type="submit" fullWidth disabled={submitting} class="mt-2" variant="blue">
			{#if submitting}
				<CircleNotch class="size-4 animate-spin" aria-hidden="true" />
				<span>Memproses...</span>
			{:else}
				<span>Buat Akun</span>
				<ArrowRight class="size-4" weight="bold" aria-hidden="true" />
			{/if}
		</Button>
	</form>

	{#snippet footer()}
		Sudah punya akun?
		<a href="/login" class="font-semibold text-brand-blue underline-offset-4 hover:underline">
			Masuk
		</a>
	{/snippet}
</AuthShell>
