export type LeadStatus = 'new' | 'qualified' | 'converted' | 'disqualified';
export type QuoteStatus = 'draft' | 'sent' | 'accepted';
export type HandoffStatus = 'draft' | 'submitted' | 'clarification_requested' | 'approved';
export type OrganizationPipelineStatus = 'active' | 'won' | 'lost' | 'empty';

export interface PipelineStageRow {
	id: number;
	name: string;
	slug: string;
	position: number;
	requiresQuote: boolean;
	isClosedWon: boolean;
	isClosedLost: boolean;
	defaultProbability: number;
}

export interface ServicePackageRow {
	id: number;
	name: string;
	description: string | null;
	defaultSlaDays: number;
}

export interface PipelineUserRow {
	id: string;
	name: string;
	email: string;
	role: 'sales' | 'am' | 'admin';
}

export interface OrganizationRow {
	id: number;
	name: string;
	sector: string | null;
	website: string | null;
	notes: string | null;
	createdAt: Date | string;
}

export interface ContactRow {
	id: number;
	organizationId: number;
	name: string;
	email: string | null;
	phone: string | null;
	title: string | null;
	isDecisionMaker: boolean;
	createdAt: Date | string;
}

export interface LeadRow {
	id: number;
	organizationId: number | null;
	organizationName: string | null;
	ownerId: string | null;
	ownerName: string | null;
	companyName: string;
	contactName: string;
	contactEmail: string | null;
	source: string | null;
	status: LeadStatus;
	notes: string | null;
	createdAt: Date | string;
}

export interface QuoteRow {
	id: number;
	dealId: number;
	title: string;
	amountIdr: number;
	termsSummary: string | null;
	status: QuoteStatus;
	createdAt: Date | string;
}

export interface PipelineDealRow {
	id: number;
	organizationId: number;
	organizationName: string;
	stageId: number;
	stageName: string;
	packageId: number | null;
	packageName: string | null;
	ownerId: string | null;
	ownerName: string | null;
	sourceDealId: number | null;
	sourceAccountId: number | null;
	title: string;
	valueIdr: number;
	probability: number;
	expectedCloseDate: string | null;
	isLocked: boolean;
	isExpansion: boolean;
	closedWonAt: Date | string | null;
	createdAt: Date | string;
	updatedAt: Date | string;
	hasClientAccount: boolean;
	clientAccountId: number | null;
	handoffStatus: HandoffStatus | null;
	quoteCount: number;
	quotes: QuoteRow[];
}

export interface OrganizationSummaryRow extends OrganizationRow {
	openDealCount: number;
	openValueIdr: number;
	wonDealCount: number;
	wonValueIdr: number;
	lostDealCount: number;
	totalDealCount: number;
	pipelineStatus: OrganizationPipelineStatus;
	highestOpenStageName: string | null;
	highestOpenStageRequiresQuote: boolean;
	needsQuoteCount: number;
	pendingHandoffCount: number;
	primaryAccountId: number | null;
	contactCount: number;
	decisionMakerName: string | null;
	nearestCloseDate: string | null;
	lastActivityAt: Date | string;
	ownerNames: string[];
}

export interface PipelineOverviewStats {
	openPipelineIdr: number;
	openDealCount: number;
	wonTotalIdr: number;
	wonDealCount: number;
	activeOrgCount: number;
	totalOrgCount: number;
	activeLeadCount: number;
}

export interface OrgPipelineStats {
	openValueIdr: number;
	openCount: number;
	wonValueIdr: number;
	wonCount: number;
	lostCount: number;
	totalCount: number;
	winRatePct: number | null;
	contactCount: number;
	primaryAccountId: number | null;
}

export interface PipelineActionData {
	ok?: boolean;
	action?: string;
	message?: string;
	gateBlocked?: boolean;
	dealId?: number;
	targetStageId?: number;
	dealTitle?: string;
	targetStageName?: string;
	locked?: boolean;
	organizationId?: number;
	contactId?: number | null;
}
