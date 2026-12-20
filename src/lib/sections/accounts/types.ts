export type AccountStatus = 'onboarding' | 'blocked_by_client' | 'active' | 'churned';
export type HealthStatus = 'green' | 'yellow' | 'red';
export type TaskOwnerType = 'internal' | 'client';
export type TaskRequirementType = 'link' | 'form' | 'approval' | 'none';
export type TaskStatus = 'pending' | 'in_progress' | 'submitted' | 'approved';
export type TouchpointChannel = 'call' | 'meeting' | 'chat' | 'email';
export type TouchpointSentiment = 'positive' | 'neutral' | 'negative';
export type ContractStatus = 'active' | 'renewal_created' | 'renewed' | 'expired';
export type StakeholderRole = 'decision_maker' | 'daily_operator' | 'billing' | 'technical';

export type ActionFeedback = {
	ok?: boolean;
	scope?: string;
	message?: string;
	warning?: string;
	expansionDealId?: number;
} | null;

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
	requirementType: TaskRequirementType;
	status: TaskStatus;
	dueAt: Date;
	submittedUrl: string | null;
	submittedText: string | null;
	completedAt: Date | null;
	position: number;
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

export const accountStatusLabels: Record<AccountStatus, string> = {
	onboarding: 'Onboarding',
	blocked_by_client: 'Terhambat Klien',
	active: 'Aktif',
	churned: 'Churned'
};

export const accountStatusTones: Record<AccountStatus, 'blue' | 'yellow' | 'green' | 'neutral'> = {
	onboarding: 'blue',
	blocked_by_client: 'yellow',
	active: 'green',
	churned: 'neutral'
};

export const healthStatusLabels: Record<HealthStatus, string> = {
	green: 'Hijau · Sehat',
	yellow: 'Kuning · Waspada',
	red: 'Merah · Risiko'
};

export const healthStatusTones: Record<HealthStatus, 'green' | 'yellow' | 'red'> = {
	green: 'green',
	yellow: 'yellow',
	red: 'red'
};

export const taskOwnerLabels: Record<TaskOwnerType, string> = {
	internal: 'Internal',
	client: 'Klien'
};

export const requirementTypeLabels: Record<TaskRequirementType, string> = {
	link: 'Tautan',
	form: 'Formulir',
	approval: 'Persetujuan',
	none: 'Tanpa Bukti'
};

export const taskStatusLabels: Record<TaskStatus, string> = {
	pending: 'Menunggu',
	in_progress: 'Berjalan',
	submitted: 'Diajukan Klien',
	approved: 'Disetujui'
};

export const taskStatusTones: Record<TaskStatus, 'neutral' | 'blue' | 'cyan' | 'green'> = {
	pending: 'neutral',
	in_progress: 'blue',
	submitted: 'cyan',
	approved: 'green'
};

export const channelLabels: Record<TouchpointChannel, string> = {
	call: 'Telepon',
	meeting: 'Rapat',
	chat: 'Chat',
	email: 'Email'
};

export const sentimentLabels: Record<TouchpointSentiment, string> = {
	positive: 'Positif',
	neutral: 'Netral',
	negative: 'Negatif'
};

export const sentimentTones: Record<TouchpointSentiment, 'green' | 'neutral' | 'red'> = {
	positive: 'green',
	neutral: 'neutral',
	negative: 'red'
};

export const contractStatusLabels: Record<ContractStatus, string> = {
	active: 'Aktif',
	renewal_created: 'Renewal Dibuat',
	renewed: 'Diperpanjang',
	expired: 'Berakhir'
};

export const contractStatusTones: Record<ContractStatus, 'green' | 'indigo' | 'blue' | 'neutral'> =
	{
		active: 'green',
		renewal_created: 'indigo',
		renewed: 'blue',
		expired: 'neutral'
	};

export const stakeholderRoleLabels: Record<StakeholderRole, string> = {
	decision_maker: 'Pengambil Keputusan',
	daily_operator: 'Operator Harian',
	billing: 'Tagihan / Finance',
	technical: 'Teknis'
};
