import type { HandoffStatus, StakeholderRole, UserRole } from '#lib/shared/enums.ts';

export type HandoffContact = {
	id: number;
	name: string;
	title: string | null;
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
	defaultSlaDays: number;
};

export type HandoffAccountManager = {
	id: string;
	name: string;
	role: UserRole;
};

export type HandoffQueueItem = {
	dealId: number;
	dealTitle: string;
	organizationId: number;
	organizationName: string;
	organizationSector: string | null;
	isExpansion: boolean;
	valueIdr: number;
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
	reviewElapsedMs: number | null;
	reviewedByName: string | null;
	reviewedAt: string | null;
	accountId: number | null;
	accountManagerName: string | null;
	portalToken: string | null;
	portalEnabled: boolean;
	contacts: HandoffContact[];
	stakeholders: HandoffStakeholder[];
};

export type HandoffPageData = {
	user: {
		id: string;
		role: UserRole;
	};
	permissions: {
		canSubmit: boolean;
		canReview: boolean;
	};
	handoffReviewHours: number;
	items: HandoffQueueItem[];
	packages: HandoffPackage[];
	accountManagers: HandoffAccountManager[];
};
