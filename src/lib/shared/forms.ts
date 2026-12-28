import type { ActionResult, SubmitFunction } from '$app/forms';
import { toastActionResult, type ActionToastOptions } from './toast.ts';

export type EnhanceWithToastOptions = ActionToastOptions & {
	setPending?: (pending: boolean) => void;
	reset?: boolean;
	beforeSubmit?: (input: Parameters<SubmitFunction>[0]) => boolean | void;
	onSuccess?: (data: Record<string, unknown> | undefined) => void;
	onResult?: (result: ActionResult) => void;
};

export function enhanceWithToast(options: EnhanceWithToastOptions = {}): SubmitFunction {
	return (input) => {
		if (options.beforeSubmit?.(input) === false) {
			input.cancel();
			return;
		}

		options.setPending?.(true);

		return async ({ result, update }) => {
			try {
				await update({ reset: options.reset ?? false });
				toastActionResult(result, options);
				options.onResult?.(result);
				if (result.type === 'success') {
					const data =
						'data' in result && result.data && typeof result.data === 'object'
							? (result.data as Record<string, unknown>)
							: undefined;
					options.onSuccess?.(data);
				}
			} finally {
				options.setPending?.(false);
			}
		};
	};
}
