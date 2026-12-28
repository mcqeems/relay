import type { ActionResult } from '$app/forms';
import { toast } from 'svelte-sonner';
import RelayToast, { type ToastVariant } from '#lib/components/ui/RelayToast.svelte';

const TOAST_DURATION_MS = 5000;

export type NotifyOptions = {
	description?: string;
	href?: string;
	actionLabel?: string;
	onAction?: () => void;
	duration?: number;
};

function show(variant: ToastVariant, title: string, options: NotifyOptions = {}): void {
	toast.custom(RelayToast, {
		duration: options.duration ?? TOAST_DURATION_MS,
		componentProps: {
			variant,
			title,
			description: options.description,
			href: options.href,
			actionLabel: options.actionLabel,
			onAction: options.onAction
		}
	});
}

export const notify = {
	success: (title: string, options?: NotifyOptions) => show('success', title, options),
	warning: (title: string, options?: NotifyOptions) => show('warning', title, options),
	error: (title: string, options?: NotifyOptions) => show('error', title, options),
	info: (title: string, options?: NotifyOptions) => show('info', title, options)
};

export type ActionToastOptions = {
	successFallback?: string;
	errorFallback?: string;
	redirectMessage?: string;
	description?: (data: Record<string, unknown>) => string | undefined;
	action?: (data: Record<string, unknown>) => { label: string; href: string } | null;
};

export function toastActionResult(result: ActionResult, options: ActionToastOptions = {}): void {
	const data =
		'data' in result && result.data && typeof result.data === 'object'
			? (result.data as Record<string, unknown>)
			: undefined;
	const message = typeof data?.message === 'string' ? data.message : undefined;
	const warning = typeof data?.warning === 'string' ? data.warning : undefined;

	if (result.type === 'success') {
		const linkAction = data ? options.action?.(data) : null;
		const notifyOpts: NotifyOptions = {
			description: warning ?? (data ? options.description?.(data) : undefined),
			href: linkAction?.href,
			actionLabel: linkAction?.label
		};

		if (warning) {
			notify.warning(
				message ?? options.successFallback ?? 'Perubahan disimpan dengan catatan.',
				notifyOpts
			);
		} else {
			notify.success(message ?? options.successFallback ?? 'Berhasil disimpan.', notifyOpts);
		}
	} else if (result.type === 'failure') {
		notify.error(message ?? options.errorFallback ?? 'Gagal memproses permintaan.');
	} else if (result.type === 'error') {
		notify.error(options.errorFallback ?? 'Terjadi gangguan pada server. Silakan coba lagi.');
	} else if (result.type === 'redirect' && options.redirectMessage) {
		notify.success(options.redirectMessage);
	}
}
