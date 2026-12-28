import type {
	AccountStatus,
	ContractStatus,
	HandoffStatus,
	HealthStatus,
	UserRole
} from '#lib/shared/enums.ts';

export type DashboardStageSummary = {
	id: number;
	name: string;
	isClosedWon: boolean;
	isClosedLost: boolean;
	count: number;
	valueIdr: number;
};

export type DashboardPendingHandoff = {
	id: number;
	dealTitle: string;
	organizationName: string;
	packageName: string | null;
	status: HandoffStatus;
	rejectionCount: number;
	submittedAt: string | null;
};

export type DashboardAttentionAccount = {
	id: number;
	organizationName: string;
	dealTitle: string;
	status: AccountStatus;
	healthStatus: HealthStatus;
	healthReason: string | null;
	accountManagerName: string | null;
	slaTargetDays: number;
	slaElapsedMs: number;
	slaPaused: boolean;
};

export type DashboardExpiringContract = {
	id: number;
	accountId: number;
	organizationName: string;
	title: string;
	valueIdr: number;
	endDate: string;
	status: ContractStatus;
	daysUntilExpiry: number;
};

export type DashboardOpenDeal = {
	id: number;
	title: string;
	organizationName: string;
	stageName: string;
	valueIdr: number;
	probability: number;
	isExpansion: boolean;
	ownerName: string | null;
};

export type DashboardData = {
	user: {
		id: string;
		name: string;
		role: UserRole;
	};
	policy: {
		onboardingTargetDays: number;
		renewalWindowDays: number;
	};
	kpis: {
		avgTimeToOnboardDays: number | null;
		handoffRejectionRatePct: number;
		pipelineVelocityIdrPerDay: number;
		nrrPct: number;
		counts: {
			totalDeals: number;
			openDeals: number;
			closedWonDeals: number;
			pendingHandoffs: number;
			activeAccounts: number;
			blockedAccounts: number;
			redHealthAccounts: number;
		};
	};
	inProgressHandoffCount: number;
	stageDistribution: DashboardStageSummary[];
	accountStatusCounts: Record<AccountStatus, number>;
	accountHealthCounts: Record<HealthStatus, number>;
	pendingHandoffs: DashboardPendingHandoff[];
	attentionAccounts: DashboardAttentionAccount[];
	expiringContracts: DashboardExpiringContract[];
	recentOpenDeals: DashboardOpenDeal[];
};
