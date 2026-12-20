import type { BadgeTone } from '#lib/components/ui/Badge.svelte';
import type { RelayRole } from '#lib/format.ts';

export type HandoffStatus = 'draft' | 'submitted' | 'clarification_requested' | 'approved';
export type StakeholderRole = 'decision_maker' | 'daily_operator' | 'billing' | 'technical';

export type HandoffContact = {
	id: number;
	name: string;
	email: string | null;
	phone: string | null;
	title: string | null;
	isDecisionMaker: boolean;
};

export type HandoffStakeholder = {
	id: number;
	contactId: number;
	contactName: string;
	contactEmail: string | null;
	contactPhone: string | null;
	contactTitle: string | null;
	roleType: StakeholderRole;
	notes: string | null;
};

export type HandoffPackage = {
	id: number;
	name: string;
	description: string | null;
	defaultSlaDays: number;
};

export type HandoffAccountManager = {
	id: string;
	name: string;
	email: string;
	role: RelayRole;
};

export type HandoffQueueItem = {
	dealId: number;
	dealTitle: string;
	organizationId: number;
	organizationName: string;
	organizationSector: string | null;
	stageName: string;
	isClosedWon: boolean;
	isExpansion: boolean;
	valueIdr: number;
	ownerId: string | null;
	ownerName: string | null;
	closedWonAt: string;
	briefId: number | null;
	status: HandoffStatus;
	packageId: number | null;
	packageName: string | null;
	packageSlaDays: number | null;
	promisedDeliverables: string;
	specialDiscounts: string;
	deadlinesSummary: string;
	constraintsNotes: string;
	clarificationReason: string | null;
	rejectionCount: number;
	submittedByName: string | null;
	submittedAt: string | null;
	reviewedByName: string | null;
	reviewedAt: string | null;
	briefUpdatedAt: string | null;
	accountId: number | null;
	accountStatus: 'onboarding' | 'blocked_by_client' | 'active' | 'churned' | null;
	accountManagerName: string | null;
	portalToken: string | null;
	portalEnabled: boolean;
	contacts: HandoffContact[];
	stakeholders: HandoffStakeholder[];
};

export type HandoffActionFeedback = {
	action?: string;
	ok?: boolean;
	dealId?: number;
	briefId?: number;
	accountId?: number;
	portalToken?: string;
	message?: string;
	fieldErrors?: Record<string, string>;
} | null;

export const handoffStatusMeta: Record<
	HandoffStatus,
	{ label: string; tone: BadgeTone; shortHint: string }
> = {
	draft: {
		label: 'Perlu Brief',
		tone: 'slate',
		shortHint: 'Menunggu Sales melengkapi brief'
	},
	submitted: {
		label: 'Menunggu Review',
		tone: 'blue',
		shortHint: 'Siap ditinjau Account Manager'
	},
	clarification_requested: {
		label: 'Klarifikasi',
		tone: 'yellow',
		shortHint: 'Perlu revisi sesuai catatan AM'
	},
	approved: {
		label: 'Disetujui',
		tone: 'green',
		shortHint: 'Akun klien & portal aktif'
	}
};

export const stakeholderRoleMeta: Record<StakeholderRole, { label: string; tone: BadgeTone }> = {
	decision_maker: {
		label: 'Pengambil Keputusan',
		tone: 'indigo'
	},
	daily_operator: {
		label: 'Operator Harian',
		tone: 'teal'
	},
	billing: {
		label: 'Keuangan & Billing',
		tone: 'yellow'
	},
	technical: {
		label: 'Teknis',
		tone: 'blue'
	}
};
