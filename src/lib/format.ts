export type RelayRole = 'sales' | 'am' | 'admin';

export const roleLabels: Record<RelayRole, string> = {
	sales: 'Sales',
	am: 'Account Manager',
	admin: 'Admin Ops'
};

const idrFormatter = new Intl.NumberFormat('id-ID', {
	maximumFractionDigits: 0
});

const compactFormatter = new Intl.NumberFormat('id-ID', {
	maximumFractionDigits: 1
});

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
	day: 'numeric',
	month: 'short',
	year: 'numeric'
});

const durationFormatter = new Intl.NumberFormat('id-ID', {
	maximumFractionDigits: 1
});

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;

export function formatIdr(value: number): string {
	if (!Number.isFinite(value)) return '-';
	const rounded = Math.round(value);
	const sign = rounded < 0 ? '-' : '';
	return `${sign}Rp ${idrFormatter.format(Math.abs(rounded))}`;
}

export function formatIdrCompact(value: number): string {
	if (!Number.isFinite(value)) return '-';
	const sign = value < 0 ? '-' : '';
	const abs = Math.abs(value);

	if (abs >= 1_000_000_000_000) {
		return `${sign}Rp ${compactFormatter.format(abs / 1_000_000_000_000)}T`;
	}
	if (abs >= 1_000_000_000) {
		return `${sign}Rp ${compactFormatter.format(abs / 1_000_000_000)}M`;
	}
	if (abs >= 1_000_000) {
		return `${sign}Rp ${compactFormatter.format(abs / 1_000_000)}jt`;
	}
	if (abs >= 1_000) {
		return `${sign}Rp ${compactFormatter.format(abs / 1_000)}rb`;
	}
	return formatIdr(value);
}

export function formatDateId(value: Date | string | null | undefined): string {
	if (value == null || value === '') return '-';
	const date = value instanceof Date ? value : new Date(value);
	if (Number.isNaN(date.getTime())) return '-';
	return dateFormatter.format(date);
}

export function formatDurationDays(days: number | null | undefined): string {
	if (days == null || !Number.isFinite(days)) return '-';
	return `${durationFormatter.format(days)} hari`;
}

function formatMsCompact(ms: number): string {
	const abs = Math.abs(ms);
	if (abs >= DAY_MS) {
		return `${durationFormatter.format(abs / DAY_MS)} hari`;
	}
	if (abs >= HOUR_MS) {
		return `${Math.max(1, Math.round(abs / HOUR_MS))} jam`;
	}
	return `${Math.max(1, Math.round(abs / MINUTE_MS))} mnt`;
}

export function formatSlaRemaining(
	targetDays: number,
	elapsedMs: number,
	paused: boolean
): { label: string; overdue: boolean; paused: boolean } {
	const safeTargetDays = Number.isFinite(targetDays) ? targetDays : 0;
	const safeElapsedMs = Number.isFinite(elapsedMs) ? elapsedMs : 0;
	const remainingMs = safeTargetDays * DAY_MS - safeElapsedMs;
	const overdue = remainingMs < 0;
	const amount = formatMsCompact(remainingMs);

	if (paused) {
		return {
			label: overdue ? `Terjeda (lewat ${amount})` : `Terjeda (sisa ${amount})`,
			overdue,
			paused: true
		};
	}

	return {
		label: overdue ? `Lewat ${amount}` : `Sisa ${amount}`,
		overdue,
		paused: false
	};
}

export function safeExternalHref(url: string | null | undefined): string | null {
	if (!url) return null;
	try {
		const parsed = new URL(url.trim());
		return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
	} catch {
		return null;
	}
}
