export const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;
const WIB_OFFSET_MS = 7 * HOUR_MS;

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

const dateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
	day: 'numeric',
	month: 'short',
	year: 'numeric',
	hour: '2-digit',
	minute: '2-digit'
});

const decimalFormatter = new Intl.NumberFormat('id-ID', {
	maximumFractionDigits: 1
});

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

export function formatIdrInputPreview(raw: string): string | null {
	const trimmed = raw.trim();
	if (!trimmed || !/^\d+$/.test(trimmed)) return null;
	const parsed = Number(trimmed);
	return Number.isSafeInteger(parsed) ? formatIdr(parsed) : null;
}

export function formatDateId(value: Date | string | null | undefined): string {
	if (value == null || value === '') return '-';
	const date = value instanceof Date ? value : new Date(value);
	if (Number.isNaN(date.getTime())) return '-';
	return dateFormatter.format(date);
}

export function formatDateTimeId(value: Date | string | null | undefined): string {
	if (value == null || value === '') return '-';
	const date = value instanceof Date ? value : new Date(value);
	if (Number.isNaN(date.getTime())) return '-';
	return dateTimeFormatter.format(date);
}

export function formatDurationDays(days: number | null | undefined): string {
	if (days == null || !Number.isFinite(days)) return '-';
	return `${decimalFormatter.format(days)} hari`;
}

export function formatPercent(value: number | null | undefined): string {
	if (value == null || !Number.isFinite(value)) return '-';
	return `${decimalFormatter.format(value)}%`;
}

export function toIsoDateString(date: Date): string {
	return date.toISOString().slice(0, 10);
}

/**
 * Formats a YYYY-MM-DD value for <input type="date"> in Asia/Jakarta (WIB, UTC+7)
 * so midnight-to-07:00 WIB defaults match the local calendar day.
 */
export function formatWibDateInput(baseDate = new Date(), offsetDays = 0): string {
	const shifted = new Date(baseDate.getTime() + WIB_OFFSET_MS + offsetDays * DAY_MS);
	return shifted.toISOString().slice(0, 10);
}

export function daysUntilIsoDate(isoDate: string, now = new Date()): number {
	const targetMs = new Date(`${isoDate}T00:00:00Z`).getTime();
	const todayUtcMs = new Date(`${toIsoDateString(now)}T00:00:00Z`).getTime();
	return Math.ceil((targetMs - todayUtcMs) / DAY_MS);
}

function formatMsCompact(ms: number): string {
	const abs = Math.abs(ms);
	if (abs >= DAY_MS) {
		return `${decimalFormatter.format(abs / DAY_MS)} hari`;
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

export function formatReviewSlaHint(
	targetHours: number,
	elapsedMs: number
): { label: string; overdue: boolean } {
	const remainingHours = Math.round(targetHours - elapsedMs / HOUR_MS);
	if (remainingHours < 0) {
		return { label: `Lewat SLA review ${Math.abs(remainingHours)} jam`, overdue: true };
	}
	return { label: `Sisa SLA review ${remainingHours} jam`, overdue: false };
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
