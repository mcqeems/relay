import type {
	AccountStatus,
	ContractStatus,
	HandoffStatus,
	HealthStatus,
	LeadStatus,
	QuoteStatus,
	RequirementType,
	StakeholderRole,
	TaskOwnerType,
	TaskStatus,
	TouchpointChannel,
	TouchpointSentiment,
	UserRole
} from './enums.ts';

export type BadgeTone =
	'neutral' | 'teal' | 'cyan' | 'blue' | 'indigo' | 'green' | 'yellow' | 'red' | 'slate';

export type StatusMeta = {
	label: string;
	tone: BadgeTone;
};

export type AutomationDelta = {
	blockersOpened: number;
	blockersResolved: number;
	healthUpdated: number;
	renewalsCreated: number;
};

export function toSelectItems<Key extends string>(
	meta: Record<Key, { label: string }>,
	keys?: readonly Key[]
): Array<{ value: Key; label: string }> {
	const orderedKeys = keys ?? (Object.keys(meta) as Key[]);
	return orderedKeys.map((value) => ({ value, label: meta[value].label }));
}

export const roleLabels: Record<UserRole, string> = {
	sales: 'Sales',
	am: 'Account Manager',
	admin: 'Admin Ops'
};

export const roleBadgeTones: Record<UserRole, BadgeTone> = {
	sales: 'teal',
	am: 'blue',
	admin: 'indigo'
};

export const leadStatusMeta: Record<LeadStatus, StatusMeta> = {
	new: { label: 'Baru', tone: 'blue' },
	qualified: { label: 'Terkualifikasi', tone: 'teal' },
	converted: { label: 'Terkonversi', tone: 'green' },
	disqualified: { label: 'Tidak Lolos', tone: 'neutral' }
};

export const quoteStatusMeta: Record<QuoteStatus, StatusMeta> = {
	draft: { label: 'Draf', tone: 'neutral' },
	sent: { label: 'Terkirim', tone: 'blue' },
	accepted: { label: 'Disetujui', tone: 'green' }
};

export const handoffStatusMeta: Record<HandoffStatus, StatusMeta> = {
	draft: { label: 'Perlu Brief', tone: 'slate' },
	submitted: { label: 'Menunggu Review', tone: 'blue' },
	clarification_requested: { label: 'Klarifikasi', tone: 'yellow' },
	approved: { label: 'Disetujui', tone: 'green' }
};

export const stakeholderRoleMeta: Record<StakeholderRole, StatusMeta> = {
	decision_maker: { label: 'Pengambil Keputusan', tone: 'indigo' },
	daily_operator: { label: 'Operator Harian', tone: 'teal' },
	billing: { label: 'Keuangan & Billing', tone: 'yellow' },
	technical: { label: 'Teknis / IT', tone: 'blue' }
};

export const accountStatusMeta: Record<AccountStatus, StatusMeta> = {
	onboarding: { label: 'Onboarding', tone: 'blue' },
	blocked_by_client: { label: 'Terhambat Klien', tone: 'red' },
	active: { label: 'Aktif', tone: 'green' },
	churned: { label: 'Churned', tone: 'neutral' }
};

export const healthStatusMeta: Record<HealthStatus, StatusMeta & { shortLabel: string }> = {
	green: { label: 'Hijau · Sehat', shortLabel: 'Sehat', tone: 'green' },
	yellow: { label: 'Kuning · Waspada', shortLabel: 'Waspada', tone: 'yellow' },
	red: { label: 'Merah · Risiko', shortLabel: 'Risiko', tone: 'red' }
};

export const taskOwnerMeta: Record<TaskOwnerType, StatusMeta & { optionLabel: string }> = {
	internal: { label: 'Internal', optionLabel: 'Internal (Tim RELAY)', tone: 'blue' },
	client: { label: 'Klien', optionLabel: 'Klien (Portal Klien)', tone: 'teal' }
};

export const requirementTypeMeta: Record<
	RequirementType,
	{ label: string; optionLabel: string; portalHint: string }
> = {
	none: {
		label: 'Standar',
		optionLabel: 'Standar (Tanpa bukti)',
		portalHint: 'Konfirmasi jika langkah ini sudah selesai dilakukan.'
	},
	link: {
		label: 'Tautan',
		optionLabel: 'Tautan (URL)',
		portalHint: 'Sertakan tautan dokumen, aset, atau akses yang diminta.'
	},
	form: {
		label: 'Formulir',
		optionLabel: 'Formulir (Teks)',
		portalHint: 'Isikan informasi atau catatan yang dibutuhkan tim RELAY.'
	},
	approval: {
		label: 'Persetujuan',
		optionLabel: 'Persetujuan',
		portalHint: 'Berikan persetujuan resmi agar proses dapat dilanjutkan.'
	}
};

export const taskStatusMeta: Record<TaskStatus, StatusMeta> = {
	pending: { label: 'Menunggu', tone: 'neutral' },
	in_progress: { label: 'Dikerjakan', tone: 'blue' },
	submitted: { label: 'Dikirim Klien', tone: 'yellow' },
	approved: { label: 'Disetujui', tone: 'green' }
};

export const touchpointChannelMeta: Record<TouchpointChannel, { label: string }> = {
	call: { label: 'Telepon' },
	meeting: { label: 'Meeting' },
	chat: { label: 'Chat / WhatsApp' },
	email: { label: 'Email' }
};

export const touchpointSentimentMeta: Record<TouchpointSentiment, StatusMeta> = {
	positive: { label: 'Positif', tone: 'green' },
	neutral: { label: 'Netral', tone: 'neutral' },
	negative: { label: 'Negatif', tone: 'red' }
};

export const contractStatusMeta: Record<ContractStatus, StatusMeta> = {
	active: { label: 'Aktif', tone: 'green' },
	renewal_created: { label: 'Renewal Dibuat', tone: 'teal' },
	renewed: { label: 'Diperpanjang', tone: 'blue' },
	expired: { label: 'Berakhir', tone: 'neutral' }
};

export function formatAutomationSummary(
	delta: AutomationDelta,
	renewalWindowDays = 60
): string | null {
	const parts: string[] = [];
	if (delta.blockersOpened > 0) parts.push(`${delta.blockersOpened} blocker baru dibuka`);
	if (delta.blockersResolved > 0) parts.push(`${delta.blockersResolved} blocker terselesaikan`);
	if (delta.healthUpdated > 0) parts.push(`${delta.healthUpdated} status kesehatan diperbarui`);
	if (delta.renewalsCreated > 0) {
		parts.push(`${delta.renewalsCreated} deal perpanjangan H-${renewalWindowDays} dibuat`);
	}
	return parts.length > 0 ? parts.join(' · ') : null;
}
