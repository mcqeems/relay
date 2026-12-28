export const userRoleValues = ['sales', 'am', 'admin'] as const;
export type UserRole = (typeof userRoleValues)[number];

export const taskOwnerTypeValues = ['internal', 'client'] as const;
export type TaskOwnerType = (typeof taskOwnerTypeValues)[number];

export const requirementTypeValues = ['link', 'form', 'approval', 'none'] as const;
export type RequirementType = (typeof requirementTypeValues)[number];

export const leadStatusValues = ['new', 'qualified', 'converted', 'disqualified'] as const;
export type LeadStatus = (typeof leadStatusValues)[number];
export type EditableLeadStatus = Exclude<LeadStatus, 'converted'>;

export const quoteStatusValues = ['draft', 'sent', 'accepted'] as const;
export type QuoteStatus = (typeof quoteStatusValues)[number];

export const handoffStatusValues = [
	'draft',
	'submitted',
	'clarification_requested',
	'approved'
] as const;
export type HandoffStatus = (typeof handoffStatusValues)[number];

export const stakeholderRoleValues = [
	'decision_maker',
	'daily_operator',
	'billing',
	'technical'
] as const;
export type StakeholderRole = (typeof stakeholderRoleValues)[number];

export const accountStatusValues = [
	'onboarding',
	'blocked_by_client',
	'active',
	'churned'
] as const;
export type AccountStatus = (typeof accountStatusValues)[number];

export const healthStatusValues = ['green', 'yellow', 'red'] as const;
export type HealthStatus = (typeof healthStatusValues)[number];

export const taskStatusValues = ['pending', 'in_progress', 'submitted', 'approved'] as const;
export type TaskStatus = (typeof taskStatusValues)[number];

export const touchpointChannelValues = ['call', 'meeting', 'chat', 'email'] as const;
export type TouchpointChannel = (typeof touchpointChannelValues)[number];

export const touchpointSentimentValues = ['positive', 'neutral', 'negative'] as const;
export type TouchpointSentiment = (typeof touchpointSentimentValues)[number];

export const contractStatusValues = ['active', 'renewal_created', 'renewed', 'expired'] as const;
export type ContractStatus = (typeof contractStatusValues)[number];
