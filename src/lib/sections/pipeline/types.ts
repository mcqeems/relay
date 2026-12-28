import type { HandoffStatus, LeadStatus, QuoteStatus } from '#lib/shared/enums.ts';

export type { HandoffStatus, LeadStatus, QuoteStatus };

export type OrganizationPipelineStatus = 'active' | 'won' | 'lost' | 'empty';

export interface PipelineStageRow {
	id: number;
	name: string;
	position: number;
	requiresQuote: boolean;
	isClosedWon: boolean;
	isClosedLost: boolean;
	defaultProbability: number;
}

export interface ServicePackageOption {
	id: number;
	name: string;
}

export interface PipelineUserOption {
	id: string;
	name: string;
}

export interface OrganizationOption {
	id: number;
	name: string;
}

export interface OrganizationRow extends OrganizationOption {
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
	title: string;
	valueIdr: number;
	probability: number;
	expectedCloseDate: string | null;
	isLocked: boolean;
	isExpansion: boolean;
	closedWonAt: Date | string | null;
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
	totalDealCount: number;
	pipelineStatus: OrganizationPipelineStatus;
	highestOpenStageName: string | null;
	highestOpenStageRequiresQuote: boolean;
	needsQuoteCount: number;
	pendingHandoffCount: number;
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

export interface OrganizationPipelineStats {
	openValueIdr: number;
	openCount: number;
	wonValueIdr: number;
	wonCount: number;
	lostCount: number;
	winRatePct: number | null;
	contactCount: number;
	primaryAccountId: number | null;
}

export interface PipelineActionData {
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
