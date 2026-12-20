import { relations } from 'drizzle-orm';
import {
	bigint,
	boolean,
	date,
	index,
	int,
	mysqlEnum,
	mysqlTable,
	text,
	timestamp,
	uniqueIndex,
	varchar
} from 'drizzle-orm/mysql-core';
import { user } from './auth.schema';

// ── Admin & Config ───────────────────────────────────────────────────────────

export const pipelineStage = mysqlTable(
	'pipeline_stage',
	{
		id: int('id').autoincrement().primaryKey(),
		name: varchar('name', { length: 100 }).notNull(),
		slug: varchar('slug', { length: 64 }).notNull().unique(),
		position: int('position').notNull().default(0),
		requiresQuote: boolean('requires_quote').notNull().default(false),
		isClosedWon: boolean('is_closed_won').notNull().default(false),
		isClosedLost: boolean('is_closed_lost').notNull().default(false),
		defaultProbability: int('default_probability').notNull().default(20),
		createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull()
	},
	(t) => [index('pipeline_stage_position_idx').on(t.position)]
);

export const servicePackage = mysqlTable('service_package', {
	id: int('id').autoincrement().primaryKey(),
	name: varchar('name', { length: 120 }).notNull(),
	description: text('description'),
	defaultSlaDays: int('default_sla_days').notNull().default(14),
	createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull()
});

export const taskOwnerTypeValues = ['internal', 'client'] as const;
export const requirementTypeValues = ['link', 'form', 'approval', 'none'] as const;

export const packageTaskTemplate = mysqlTable(
	'package_task_template',
	{
		id: int('id').autoincrement().primaryKey(),
		packageId: int('package_id')
			.notNull()
			.references(() => servicePackage.id, { onDelete: 'cascade' }),
		title: varchar('title', { length: 200 }).notNull(),
		ownerType: mysqlEnum('owner_type', taskOwnerTypeValues).notNull().default('internal'),
		requirementType: mysqlEnum('requirement_type', requirementTypeValues).notNull().default('none'),
		dueOffsetDays: int('due_offset_days').notNull().default(3),
		position: int('position').notNull().default(0)
	},
	(t) => [index('pkg_task_tpl_package_idx').on(t.packageId)]
);

export const slaPolicy = mysqlTable('sla_policy', {
	id: int('id').autoincrement().primaryKey(),
	name: varchar('name', { length: 120 }).notNull(),
	handoffReviewHours: int('handoff_review_hours').notNull().default(24),
	onboardingTargetDays: int('onboarding_target_days').notNull().default(14),
	clientDueGraceDays: int('client_due_grace_days').notNull().default(0),
	renewalWindowDays: int('renewal_window_days').notNull().default(60),
	inactivityHealthDays: int('inactivity_health_days').notNull().default(14),
	isActive: boolean('is_active').notNull().default(true),
	updatedAt: timestamp('updated_at', { fsp: 3 })
		.defaultNow()
		.$onUpdate(() => /* @__PURE__ */ new Date())
		.notNull()
});

// ── Domain 1: Pipeline & Deal Engine ─────────────────────────────────────────

export const organization = mysqlTable('organization', {
	id: int('id').autoincrement().primaryKey(),
	name: varchar('name', { length: 200 }).notNull(),
	sector: varchar('sector', { length: 120 }),
	website: varchar('website', { length: 255 }),
	notes: text('notes'),
	createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull()
});

export const contact = mysqlTable(
	'contact',
	{
		id: int('id').autoincrement().primaryKey(),
		organizationId: int('organization_id')
			.notNull()
			.references(() => organization.id, { onDelete: 'cascade' }),
		name: varchar('name', { length: 160 }).notNull(),
		email: varchar('email', { length: 255 }),
		phone: varchar('phone', { length: 40 }),
		title: varchar('title', { length: 120 }),
		isDecisionMaker: boolean('is_decision_maker').notNull().default(false),
		createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull()
	},
	(t) => [index('contact_org_idx').on(t.organizationId)]
);

export const leadStatusValues = ['new', 'qualified', 'converted', 'disqualified'] as const;

export const lead = mysqlTable(
	'lead',
	{
		id: int('id').autoincrement().primaryKey(),
		organizationId: int('organization_id').references(() => organization.id, {
			onDelete: 'set null'
		}),
		ownerId: varchar('owner_id', { length: 36 }).references(() => user.id, {
			onDelete: 'set null'
		}),
		companyName: varchar('company_name', { length: 200 }).notNull(),
		contactName: varchar('contact_name', { length: 160 }).notNull(),
		contactEmail: varchar('contact_email', { length: 255 }),
		source: varchar('source', { length: 100 }),
		status: mysqlEnum('status', leadStatusValues).notNull().default('new'),
		notes: text('notes'),
		createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull()
	},
	(t) => [index('lead_owner_idx').on(t.ownerId), index('lead_status_idx').on(t.status)]
);

export const deal = mysqlTable(
	'deal',
	{
		id: int('id').autoincrement().primaryKey(),
		organizationId: int('organization_id')
			.notNull()
			.references(() => organization.id, { onDelete: 'restrict' }),
		stageId: int('stage_id')
			.notNull()
			.references(() => pipelineStage.id, { onDelete: 'restrict' }),
		packageId: int('package_id').references(() => servicePackage.id, { onDelete: 'set null' }),
		ownerId: varchar('owner_id', { length: 36 }).references(() => user.id, {
			onDelete: 'set null'
		}),
		// Back-pointers kept un-constrained to avoid circular DDL order in MySQL.
		sourceDealId: int('source_deal_id'),
		sourceAccountId: int('source_account_id'),
		title: varchar('title', { length: 200 }).notNull(),
		valueIdr: bigint('value_idr', { mode: 'number' }).notNull().default(0),
		probability: int('probability').notNull().default(20),
		expectedCloseDate: date('expected_close_date', { mode: 'string' }),
		isLocked: boolean('is_locked').notNull().default(false),
		isExpansion: boolean('is_expansion').notNull().default(false),
		closedWonAt: timestamp('closed_won_at', { fsp: 3 }),
		createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull(),
		updatedAt: timestamp('updated_at', { fsp: 3 })
			.defaultNow()
			.$onUpdate(() => /* @__PURE__ */ new Date())
			.notNull()
	},
	(t) => [
		index('deal_stage_idx').on(t.stageId),
		index('deal_org_idx').on(t.organizationId),
		index('deal_owner_idx').on(t.ownerId),
		index('deal_source_account_idx').on(t.sourceAccountId)
	]
);

export const quoteStatusValues = ['draft', 'sent', 'accepted'] as const;

export const proposalQuote = mysqlTable(
	'proposal_quote',
	{
		id: int('id').autoincrement().primaryKey(),
		dealId: int('deal_id')
			.notNull()
			.references(() => deal.id, { onDelete: 'cascade' }),
		title: varchar('title', { length: 200 }).notNull(),
		amountIdr: bigint('amount_idr', { mode: 'number' }).notNull().default(0),
		termsSummary: text('terms_summary'),
		status: mysqlEnum('status', quoteStatusValues).notNull().default('draft'),
		createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull()
	},
	(t) => [index('quote_deal_idx').on(t.dealId)]
);

// ── Domain 2: The Handoff Bridge ─────────────────────────────────────────────

export const handoffStatusValues = [
	'draft',
	'submitted',
	'clarification_requested',
	'approved'
] as const;

export const handoffBrief = mysqlTable(
	'handoff_brief',
	{
		id: int('id').autoincrement().primaryKey(),
		dealId: int('deal_id')
			.notNull()
			.unique()
			.references(() => deal.id, { onDelete: 'cascade' }),
		packageId: int('package_id').references(() => servicePackage.id, { onDelete: 'set null' }),
		submittedBy: varchar('submitted_by', { length: 36 }).references(() => user.id, {
			onDelete: 'set null'
		}),
		reviewedBy: varchar('reviewed_by', { length: 36 }).references(() => user.id, {
			onDelete: 'set null'
		}),
		status: mysqlEnum('status', handoffStatusValues).notNull().default('draft'),
		promisedDeliverables: text('promised_deliverables').notNull(),
		specialDiscounts: text('special_discounts'),
		deadlinesSummary: text('deadlines_summary'),
		constraintsNotes: text('constraints_notes'),
		clarificationReason: text('clarification_reason'),
		rejectionCount: int('rejection_count').notNull().default(0),
		submittedAt: timestamp('submitted_at', { fsp: 3 }),
		reviewedAt: timestamp('reviewed_at', { fsp: 3 }),
		createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull(),
		updatedAt: timestamp('updated_at', { fsp: 3 })
			.defaultNow()
			.$onUpdate(() => /* @__PURE__ */ new Date())
			.notNull()
	},
	(t) => [index('handoff_status_idx').on(t.status)]
);

export const stakeholderRoleValues = [
	'decision_maker',
	'daily_operator',
	'billing',
	'technical'
] as const;

export const dealStakeholder = mysqlTable(
	'deal_stakeholder',
	{
		id: int('id').autoincrement().primaryKey(),
		dealId: int('deal_id')
			.notNull()
			.references(() => deal.id, { onDelete: 'cascade' }),
		contactId: int('contact_id')
			.notNull()
			.references(() => contact.id, { onDelete: 'cascade' }),
		roleType: mysqlEnum('role_type', stakeholderRoleValues).notNull().default('daily_operator'),
		notes: text('notes')
	},
	(t) => [
		uniqueIndex('deal_stakeholder_unique').on(t.dealId, t.contactId),
		index('deal_stakeholder_contact_idx').on(t.contactId)
	]
);

// ── Domain 3: Onboarding & Client Portal ─────────────────────────────────────

export const accountStatusValues = [
	'onboarding',
	'blocked_by_client',
	'active',
	'churned'
] as const;
export const healthStatusValues = ['green', 'yellow', 'red'] as const;

export const clientAccount = mysqlTable(
	'client_account',
	{
		id: int('id').autoincrement().primaryKey(),
		organizationId: int('organization_id')
			.notNull()
			.references(() => organization.id, { onDelete: 'restrict' }),
		dealId: int('deal_id')
			.notNull()
			.unique()
			.references(() => deal.id, { onDelete: 'restrict' }),
		packageId: int('package_id').references(() => servicePackage.id, { onDelete: 'set null' }),
		accountManagerId: varchar('account_manager_id', { length: 36 }).references(() => user.id, {
			onDelete: 'set null'
		}),
		status: mysqlEnum('status', accountStatusValues).notNull().default('onboarding'),
		slaTargetDays: int('sla_target_days').notNull().default(14),
		slaStartedAt: timestamp('sla_started_at', { fsp: 3 }).defaultNow().notNull(),
		slaPausedAt: timestamp('sla_paused_at', { fsp: 3 }),
		slaPausedTotalMs: bigint('sla_paused_total_ms', { mode: 'number' }).notNull().default(0),
		onboardingCompletedAt: timestamp('onboarding_completed_at', { fsp: 3 }),
		healthStatus: mysqlEnum('health_status', healthStatusValues).notNull().default('green'),
		healthReason: text('health_reason'),
		portalToken: varchar('portal_token', { length: 64 }).notNull().unique(),
		portalEnabled: boolean('portal_enabled').notNull().default(true),
		createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull(),
		updatedAt: timestamp('updated_at', { fsp: 3 })
			.defaultNow()
			.$onUpdate(() => /* @__PURE__ */ new Date())
			.notNull()
	},
	(t) => [
		index('client_account_org_idx').on(t.organizationId),
		index('client_account_am_idx').on(t.accountManagerId),
		index('client_account_status_idx').on(t.status),
		index('client_account_health_idx').on(t.healthStatus)
	]
);

export const taskStatusValues = ['pending', 'in_progress', 'submitted', 'approved'] as const;

export const onboardingTask = mysqlTable(
	'onboarding_task',
	{
		id: int('id').autoincrement().primaryKey(),
		accountId: int('account_id')
			.notNull()
			.references(() => clientAccount.id, { onDelete: 'cascade' }),
		title: varchar('title', { length: 200 }).notNull(),
		ownerType: mysqlEnum('owner_type', taskOwnerTypeValues).notNull().default('internal'),
		requirementType: mysqlEnum('requirement_type', requirementTypeValues).notNull().default('none'),
		status: mysqlEnum('status', taskStatusValues).notNull().default('pending'),
		dueAt: timestamp('due_at', { fsp: 3 }).notNull(),
		submittedUrl: text('submitted_url'),
		submittedText: text('submitted_text'),
		completedAt: timestamp('completed_at', { fsp: 3 }),
		position: int('position').notNull().default(0),
		createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull()
	},
	(t) => [
		index('onboarding_task_account_idx').on(t.accountId),
		index('onboarding_task_due_idx').on(t.status, t.ownerType, t.dueAt)
	]
);

export const accountBlocker = mysqlTable(
	'account_blocker',
	{
		id: int('id').autoincrement().primaryKey(),
		accountId: int('account_id')
			.notNull()
			.references(() => clientAccount.id, { onDelete: 'cascade' }),
		taskId: int('task_id').references(() => onboardingTask.id, { onDelete: 'set null' }),
		reason: text('reason').notNull(),
		isActive: boolean('is_active').notNull().default(true),
		openedAt: timestamp('opened_at', { fsp: 3 }).defaultNow().notNull(),
		resolvedAt: timestamp('resolved_at', { fsp: 3 })
	},
	(t) => [index('blocker_account_active_idx').on(t.accountId, t.isActive)]
);

// ── Domain 4: Account Health & Expansion Engine ──────────────────────────────

export const touchpointChannelValues = ['call', 'meeting', 'chat', 'email'] as const;
export const touchpointSentimentValues = ['positive', 'neutral', 'negative'] as const;

export const touchpointLog = mysqlTable(
	'touchpoint_log',
	{
		id: int('id').autoincrement().primaryKey(),
		accountId: int('account_id')
			.notNull()
			.references(() => clientAccount.id, { onDelete: 'cascade' }),
		authorId: varchar('author_id', { length: 36 }).references(() => user.id, {
			onDelete: 'set null'
		}),
		channel: mysqlEnum('channel', touchpointChannelValues).notNull().default('call'),
		sentiment: mysqlEnum('sentiment', touchpointSentimentValues).notNull().default('neutral'),
		summary: text('summary').notNull(),
		occurredAt: timestamp('occurred_at', { fsp: 3 }).defaultNow().notNull()
	},
	(t) => [index('touchpoint_account_idx').on(t.accountId, t.occurredAt)]
);

export const contractStatusValues = ['active', 'renewal_created', 'renewed', 'expired'] as const;

export const contract = mysqlTable(
	'contract',
	{
		id: int('id').autoincrement().primaryKey(),
		accountId: int('account_id')
			.notNull()
			.references(() => clientAccount.id, { onDelete: 'cascade' }),
		// Back-pointer to auto-generated H-60 renewal deal.
		renewalDealId: int('renewal_deal_id'),
		title: varchar('title', { length: 200 }).notNull(),
		valueIdr: bigint('value_idr', { mode: 'number' }).notNull().default(0),
		startDate: date('start_date', { mode: 'string' }).notNull(),
		endDate: date('end_date', { mode: 'string' }).notNull(),
		status: mysqlEnum('status', contractStatusValues).notNull().default('active'),
		createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull()
	},
	(t) => [
		index('contract_account_idx').on(t.accountId),
		index('contract_end_idx').on(t.status, t.endDate)
	]
);

// ── Relations ────────────────────────────────────────────────────────────────

export const servicePackageRelations = relations(servicePackage, ({ many }) => ({
	templates: many(packageTaskTemplate),
	deals: many(deal),
	handoffBriefs: many(handoffBrief),
	clientAccounts: many(clientAccount)
}));

export const packageTaskTemplateRelations = relations(packageTaskTemplate, ({ one }) => ({
	package: one(servicePackage, {
		fields: [packageTaskTemplate.packageId],
		references: [servicePackage.id]
	})
}));

export const pipelineStageRelations = relations(pipelineStage, ({ many }) => ({
	deals: many(deal)
}));

export const organizationRelations = relations(organization, ({ many }) => ({
	contacts: many(contact),
	leads: many(lead),
	deals: many(deal),
	clientAccounts: many(clientAccount)
}));

export const contactRelations = relations(contact, ({ one, many }) => ({
	organization: one(organization, {
		fields: [contact.organizationId],
		references: [organization.id]
	}),
	stakeholderRoles: many(dealStakeholder)
}));

export const leadRelations = relations(lead, ({ one }) => ({
	organization: one(organization, {
		fields: [lead.organizationId],
		references: [organization.id]
	}),
	owner: one(user, { fields: [lead.ownerId], references: [user.id] })
}));

export const dealRelations = relations(deal, ({ one, many }) => ({
	organization: one(organization, {
		fields: [deal.organizationId],
		references: [organization.id]
	}),
	stage: one(pipelineStage, { fields: [deal.stageId], references: [pipelineStage.id] }),
	package: one(servicePackage, { fields: [deal.packageId], references: [servicePackage.id] }),
	owner: one(user, { fields: [deal.ownerId], references: [user.id] }),
	quotes: many(proposalQuote),
	handoffBrief: one(handoffBrief),
	stakeholders: many(dealStakeholder),
	clientAccount: one(clientAccount)
}));

export const proposalQuoteRelations = relations(proposalQuote, ({ one }) => ({
	deal: one(deal, { fields: [proposalQuote.dealId], references: [deal.id] })
}));

export const handoffBriefRelations = relations(handoffBrief, ({ one }) => ({
	deal: one(deal, { fields: [handoffBrief.dealId], references: [deal.id] }),
	package: one(servicePackage, {
		fields: [handoffBrief.packageId],
		references: [servicePackage.id]
	}),
	submitter: one(user, { fields: [handoffBrief.submittedBy], references: [user.id] }),
	reviewer: one(user, { fields: [handoffBrief.reviewedBy], references: [user.id] })
}));

export const dealStakeholderRelations = relations(dealStakeholder, ({ one }) => ({
	deal: one(deal, { fields: [dealStakeholder.dealId], references: [deal.id] }),
	contact: one(contact, { fields: [dealStakeholder.contactId], references: [contact.id] })
}));

export const clientAccountRelations = relations(clientAccount, ({ one, many }) => ({
	organization: one(organization, {
		fields: [clientAccount.organizationId],
		references: [organization.id]
	}),
	deal: one(deal, { fields: [clientAccount.dealId], references: [deal.id] }),
	package: one(servicePackage, {
		fields: [clientAccount.packageId],
		references: [servicePackage.id]
	}),
	accountManager: one(user, {
		fields: [clientAccount.accountManagerId],
		references: [user.id]
	}),
	tasks: many(onboardingTask),
	blockers: many(accountBlocker),
	touchpoints: many(touchpointLog),
	contracts: many(contract)
}));

export const onboardingTaskRelations = relations(onboardingTask, ({ one, many }) => ({
	account: one(clientAccount, {
		fields: [onboardingTask.accountId],
		references: [clientAccount.id]
	}),
	blockers: many(accountBlocker)
}));

export const accountBlockerRelations = relations(accountBlocker, ({ one }) => ({
	account: one(clientAccount, {
		fields: [accountBlocker.accountId],
		references: [clientAccount.id]
	}),
	task: one(onboardingTask, {
		fields: [accountBlocker.taskId],
		references: [onboardingTask.id]
	})
}));

export const touchpointLogRelations = relations(touchpointLog, ({ one }) => ({
	account: one(clientAccount, {
		fields: [touchpointLog.accountId],
		references: [clientAccount.id]
	}),
	author: one(user, { fields: [touchpointLog.authorId], references: [user.id] })
}));

export const contractRelations = relations(contract, ({ one }) => ({
	account: one(clientAccount, {
		fields: [contract.accountId],
		references: [clientAccount.id]
	})
}));

export * from './auth.schema';
