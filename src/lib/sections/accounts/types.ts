import type {
	AccountStatus,
	ContractStatus,
	HealthStatus,
	RequirementType,
	StakeholderRole,
	TaskOwnerType,
	TaskStatus,
	TouchpointChannel,
	TouchpointSentiment
} from '#lib/shared/enums.ts';

export type {
	AccountStatus,
	ContractStatus,
	HealthStatus,
	RequirementType,
	StakeholderRole,
	TaskOwnerType,
	TaskStatus,
	TouchpointChannel,
	TouchpointSentiment
};

export type AccountRowData = {
	id: number;
	organizationId: number;
	dealId: number;
	packageId: number | null;
	accountManagerId: string | null;
	status: AccountStatus;
	slaTargetDays: number;
	slaStartedAt: Date;
	slaPausedAt: Date | null;
	slaPausedTotalMs: number;
	slaElapsedMs: number;
	slaPaused: boolean;
	onboardingCompletedAt: Date | null;
	healthStatus: HealthStatus;
	healthReason: string | null;
	portalToken: string;
	portalEnabled: boolean;
	portalUrl: string;
	createdAt: Date;
	updatedAt: Date;
};

export type OrganizationSummary = {
	id: number;
	name: string;
	sector: string | null;
	website: string | null;
};

export type DealSummary = {
	id: number;
	title: string;
	valueIdr: number;
	isExpansion: boolean;
	closedWonAt: Date | null;
};

export type BriefSummary = {
	id: number;
	status: string;
	promisedDeliverables: string;
	specialDiscounts: string | null;
	deadlinesSummary: string | null;
	constraintsNotes: string | null;
	submittedAt: Date | null;
	reviewedAt: Date | null;
	submitterName: string | null;
	reviewerName: string | null;
} | null;

export type ServicePackageSummary = {
	id: number;
	name: string;
	description: string | null;
	defaultSlaDays: number;
} | null;

export type StakeholderRow = {
	id: number;
	roleType: StakeholderRole;
	notes: string | null;
	contactId: number;
	contactName: string;
	contactEmail: string | null;
	contactPhone: string | null;
	contactTitle: string | null;
	isDecisionMaker: boolean;
};

export type TaskRow = {
	id: number;
	accountId: number;
	title: string;
	ownerType: TaskOwnerType;
	requirementType: RequirementType;
	status: TaskStatus;
	dueAt: Date;
	submittedUrl: string | null;
	submittedText: string | null;
	completedAt: Date | null;
	position: number;
	isOverdue: boolean;
};

export type BlockerRow = {
	id: number;
	accountId: number;
	taskId: number | null;
	taskTitle: string | null;
	reason: string;
	isActive: boolean;
	openedAt: Date;
	resolvedAt: Date | null;
};

export type TouchpointRow = {
	id: number;
	accountId: number;
	authorId: string | null;
	authorName: string | null;
	channel: TouchpointChannel;
	sentiment: TouchpointSentiment;
	summary: string;
	occurredAt: Date;
};

export type ContractRow = {
	id: number;
	accountId: number;
	renewalDealId: number | null;
	title: string;
	valueIdr: number;
	startDate: string;
	endDate: string;
	status: ContractStatus;
	daysUntilExpiry: number;
};

export type ManagerOption = {
	id: string;
	name: string;
	email: string;
	role: 'am' | 'admin';
};

export type SlaPolicySummary = {
	handoffReviewHours: number;
	onboardingTargetDays: number;
	clientDueGraceDays: number;
	renewalWindowDays: number;
	inactivityHealthDays: number;
};

export type AccountDetailData = {
	canEdit: boolean;
	account: AccountRowData;
	organization: OrganizationSummary;
	deal: DealSummary;
	brief: BriefSummary;
	servicePackage: ServicePackageSummary;
	accountManager: ManagerOption | null;
	tasks: TaskRow[];
	blockers: BlockerRow[];
	touchpoints: TouchpointRow[];
	contracts: ContractRow[];
	stakeholders: StakeholderRow[];
	managers: ManagerOption[];
	slaPolicy: SlaPolicySummary;
};
