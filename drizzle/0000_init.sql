CREATE TABLE `account_blocker` (
	`id` int AUTO_INCREMENT NOT NULL,
	`account_id` int NOT NULL,
	`task_id` int,
	`reason` text NOT NULL,
	`is_active` boolean NOT NULL DEFAULT true,
	`opened_at` timestamp(3) NOT NULL DEFAULT (now()),
	`resolved_at` timestamp(3),
	CONSTRAINT `account_blocker_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `client_account` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organization_id` int NOT NULL,
	`deal_id` int NOT NULL,
	`package_id` int,
	`account_manager_id` varchar(36),
	`status` enum('onboarding','blocked_by_client','active','churned') NOT NULL DEFAULT 'onboarding',
	`sla_target_days` int NOT NULL DEFAULT 14,
	`sla_started_at` timestamp(3) NOT NULL DEFAULT (now()),
	`sla_paused_at` timestamp(3),
	`sla_paused_total_ms` bigint NOT NULL DEFAULT 0,
	`onboarding_completed_at` timestamp(3),
	`health_status` enum('green','yellow','red') NOT NULL DEFAULT 'green',
	`health_reason` text,
	`portal_token` varchar(64) NOT NULL,
	`portal_enabled` boolean NOT NULL DEFAULT true,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `client_account_id` PRIMARY KEY(`id`),
	CONSTRAINT `client_account_deal_id_unique` UNIQUE(`deal_id`),
	CONSTRAINT `client_account_portal_token_unique` UNIQUE(`portal_token`)
);
--> statement-breakpoint
CREATE TABLE `contact` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organization_id` int NOT NULL,
	`name` varchar(160) NOT NULL,
	`email` varchar(255),
	`phone` varchar(40),
	`title` varchar(120),
	`is_decision_maker` boolean NOT NULL DEFAULT false,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `contact_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `contract` (
	`id` int AUTO_INCREMENT NOT NULL,
	`account_id` int NOT NULL,
	`renewal_deal_id` int,
	`title` varchar(200) NOT NULL,
	`value_idr` bigint NOT NULL DEFAULT 0,
	`start_date` date NOT NULL,
	`end_date` date NOT NULL,
	`status` enum('active','renewal_created','renewed','expired') NOT NULL DEFAULT 'active',
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `contract_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `deal` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organization_id` int NOT NULL,
	`stage_id` int NOT NULL,
	`package_id` int,
	`owner_id` varchar(36),
	`source_deal_id` int,
	`source_account_id` int,
	`title` varchar(200) NOT NULL,
	`value_idr` bigint NOT NULL DEFAULT 0,
	`probability` int NOT NULL DEFAULT 20,
	`expected_close_date` date,
	`is_locked` boolean NOT NULL DEFAULT false,
	`is_expansion` boolean NOT NULL DEFAULT false,
	`closed_won_at` timestamp(3),
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `deal_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `deal_stakeholder` (
	`id` int AUTO_INCREMENT NOT NULL,
	`deal_id` int NOT NULL,
	`contact_id` int NOT NULL,
	`role_type` enum('decision_maker','daily_operator','billing','technical') NOT NULL DEFAULT 'daily_operator',
	`notes` text,
	CONSTRAINT `deal_stakeholder_id` PRIMARY KEY(`id`),
	CONSTRAINT `deal_stakeholder_unique` UNIQUE(`deal_id`,`contact_id`)
);
--> statement-breakpoint
CREATE TABLE `handoff_brief` (
	`id` int AUTO_INCREMENT NOT NULL,
	`deal_id` int NOT NULL,
	`package_id` int,
	`submitted_by` varchar(36),
	`reviewed_by` varchar(36),
	`status` enum('draft','submitted','clarification_requested','approved') NOT NULL DEFAULT 'draft',
	`promised_deliverables` text NOT NULL,
	`special_discounts` text,
	`deadlines_summary` text,
	`constraints_notes` text,
	`clarification_reason` text,
	`rejection_count` int NOT NULL DEFAULT 0,
	`submitted_at` timestamp(3),
	`reviewed_at` timestamp(3),
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `handoff_brief_id` PRIMARY KEY(`id`),
	CONSTRAINT `handoff_brief_deal_id_unique` UNIQUE(`deal_id`)
);
--> statement-breakpoint
CREATE TABLE `lead` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organization_id` int,
	`owner_id` varchar(36),
	`company_name` varchar(200) NOT NULL,
	`contact_name` varchar(160) NOT NULL,
	`contact_email` varchar(255),
	`source` varchar(100),
	`status` enum('new','qualified','converted','disqualified') NOT NULL DEFAULT 'new',
	`notes` text,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `lead_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `onboarding_task` (
	`id` int AUTO_INCREMENT NOT NULL,
	`account_id` int NOT NULL,
	`title` varchar(200) NOT NULL,
	`owner_type` enum('internal','client') NOT NULL DEFAULT 'internal',
	`requirement_type` enum('link','form','approval','none') NOT NULL DEFAULT 'none',
	`status` enum('pending','in_progress','submitted','approved') NOT NULL DEFAULT 'pending',
	`due_at` timestamp(3) NOT NULL,
	`submitted_url` text,
	`submitted_text` text,
	`completed_at` timestamp(3),
	`position` int NOT NULL DEFAULT 0,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `onboarding_task_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `organization` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(200) NOT NULL,
	`sector` varchar(120),
	`website` varchar(255),
	`notes` text,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `organization_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `package_task_template` (
	`id` int AUTO_INCREMENT NOT NULL,
	`package_id` int NOT NULL,
	`title` varchar(200) NOT NULL,
	`owner_type` enum('internal','client') NOT NULL DEFAULT 'internal',
	`requirement_type` enum('link','form','approval','none') NOT NULL DEFAULT 'none',
	`due_offset_days` int NOT NULL DEFAULT 3,
	`position` int NOT NULL DEFAULT 0,
	CONSTRAINT `package_task_template_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `pipeline_stage` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`slug` varchar(64) NOT NULL,
	`position` int NOT NULL DEFAULT 0,
	`requires_quote` boolean NOT NULL DEFAULT false,
	`is_closed_won` boolean NOT NULL DEFAULT false,
	`is_closed_lost` boolean NOT NULL DEFAULT false,
	`default_probability` int NOT NULL DEFAULT 20,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `pipeline_stage_id` PRIMARY KEY(`id`),
	CONSTRAINT `pipeline_stage_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `proposal_quote` (
	`id` int AUTO_INCREMENT NOT NULL,
	`deal_id` int NOT NULL,
	`title` varchar(200) NOT NULL,
	`amount_idr` bigint NOT NULL DEFAULT 0,
	`terms_summary` text,
	`status` enum('draft','sent','accepted') NOT NULL DEFAULT 'draft',
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `proposal_quote_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `service_package` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(120) NOT NULL,
	`description` text,
	`default_sla_days` int NOT NULL DEFAULT 14,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `service_package_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sla_policy` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(120) NOT NULL,
	`handoff_review_hours` int NOT NULL DEFAULT 24,
	`onboarding_target_days` int NOT NULL DEFAULT 14,
	`client_due_grace_days` int NOT NULL DEFAULT 0,
	`renewal_window_days` int NOT NULL DEFAULT 60,
	`inactivity_health_days` int NOT NULL DEFAULT 14,
	`is_active` boolean NOT NULL DEFAULT true,
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `sla_policy_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `touchpoint_log` (
	`id` int AUTO_INCREMENT NOT NULL,
	`account_id` int NOT NULL,
	`author_id` varchar(36),
	`channel` enum('call','meeting','chat','email') NOT NULL DEFAULT 'call',
	`sentiment` enum('positive','neutral','negative') NOT NULL DEFAULT 'neutral',
	`summary` text NOT NULL,
	`occurred_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `touchpoint_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `account` (
	`id` varchar(36) NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` timestamp(3),
	`refresh_token_expires_at` timestamp(3),
	`scope` text,
	`password` text,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL,
	CONSTRAINT `account_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `session` (
	`id` varchar(36) NOT NULL,
	`expires_at` timestamp(3) NOT NULL,
	`token` varchar(255) NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`user_id` varchar(36) NOT NULL,
	CONSTRAINT `session_id` PRIMARY KEY(`id`),
	CONSTRAINT `session_token_unique` UNIQUE(`token`)
);
--> statement-breakpoint
CREATE TABLE `user` (
	`id` varchar(36) NOT NULL,
	`name` varchar(255) NOT NULL,
	`email` varchar(255) NOT NULL,
	`email_verified` boolean NOT NULL DEFAULT false,
	`image` text,
	`role` enum('sales','am','admin') NOT NULL DEFAULT 'sales',
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `user_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `verification` (
	`id` varchar(36) NOT NULL,
	`identifier` varchar(255) NOT NULL,
	`value` text NOT NULL,
	`expires_at` timestamp(3) NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `verification_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `account_blocker` ADD CONSTRAINT `account_blocker_account_id_client_account_id_fk` FOREIGN KEY (`account_id`) REFERENCES `client_account`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `account_blocker` ADD CONSTRAINT `account_blocker_task_id_onboarding_task_id_fk` FOREIGN KEY (`task_id`) REFERENCES `onboarding_task`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `client_account` ADD CONSTRAINT `client_account_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `client_account` ADD CONSTRAINT `client_account_deal_id_deal_id_fk` FOREIGN KEY (`deal_id`) REFERENCES `deal`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `client_account` ADD CONSTRAINT `client_account_package_id_service_package_id_fk` FOREIGN KEY (`package_id`) REFERENCES `service_package`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `client_account` ADD CONSTRAINT `client_account_account_manager_id_user_id_fk` FOREIGN KEY (`account_manager_id`) REFERENCES `user`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `contact` ADD CONSTRAINT `contact_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `contract` ADD CONSTRAINT `contract_account_id_client_account_id_fk` FOREIGN KEY (`account_id`) REFERENCES `client_account`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `deal` ADD CONSTRAINT `deal_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `deal` ADD CONSTRAINT `deal_stage_id_pipeline_stage_id_fk` FOREIGN KEY (`stage_id`) REFERENCES `pipeline_stage`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `deal` ADD CONSTRAINT `deal_package_id_service_package_id_fk` FOREIGN KEY (`package_id`) REFERENCES `service_package`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `deal` ADD CONSTRAINT `deal_owner_id_user_id_fk` FOREIGN KEY (`owner_id`) REFERENCES `user`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `deal_stakeholder` ADD CONSTRAINT `deal_stakeholder_deal_id_deal_id_fk` FOREIGN KEY (`deal_id`) REFERENCES `deal`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `deal_stakeholder` ADD CONSTRAINT `deal_stakeholder_contact_id_contact_id_fk` FOREIGN KEY (`contact_id`) REFERENCES `contact`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `handoff_brief` ADD CONSTRAINT `handoff_brief_deal_id_deal_id_fk` FOREIGN KEY (`deal_id`) REFERENCES `deal`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `handoff_brief` ADD CONSTRAINT `handoff_brief_package_id_service_package_id_fk` FOREIGN KEY (`package_id`) REFERENCES `service_package`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `handoff_brief` ADD CONSTRAINT `handoff_brief_submitted_by_user_id_fk` FOREIGN KEY (`submitted_by`) REFERENCES `user`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `handoff_brief` ADD CONSTRAINT `handoff_brief_reviewed_by_user_id_fk` FOREIGN KEY (`reviewed_by`) REFERENCES `user`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lead` ADD CONSTRAINT `lead_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lead` ADD CONSTRAINT `lead_owner_id_user_id_fk` FOREIGN KEY (`owner_id`) REFERENCES `user`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `onboarding_task` ADD CONSTRAINT `onboarding_task_account_id_client_account_id_fk` FOREIGN KEY (`account_id`) REFERENCES `client_account`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `package_task_template` ADD CONSTRAINT `package_task_template_package_id_service_package_id_fk` FOREIGN KEY (`package_id`) REFERENCES `service_package`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `proposal_quote` ADD CONSTRAINT `proposal_quote_deal_id_deal_id_fk` FOREIGN KEY (`deal_id`) REFERENCES `deal`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `touchpoint_log` ADD CONSTRAINT `touchpoint_log_account_id_client_account_id_fk` FOREIGN KEY (`account_id`) REFERENCES `client_account`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `touchpoint_log` ADD CONSTRAINT `touchpoint_log_author_id_user_id_fk` FOREIGN KEY (`author_id`) REFERENCES `user`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `account` ADD CONSTRAINT `account_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `session` ADD CONSTRAINT `session_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `blocker_account_active_idx` ON `account_blocker` (`account_id`,`is_active`);--> statement-breakpoint
CREATE INDEX `client_account_org_idx` ON `client_account` (`organization_id`);--> statement-breakpoint
CREATE INDEX `client_account_am_idx` ON `client_account` (`account_manager_id`);--> statement-breakpoint
CREATE INDEX `client_account_status_idx` ON `client_account` (`status`);--> statement-breakpoint
CREATE INDEX `client_account_health_idx` ON `client_account` (`health_status`);--> statement-breakpoint
CREATE INDEX `contact_org_idx` ON `contact` (`organization_id`);--> statement-breakpoint
CREATE INDEX `contract_account_idx` ON `contract` (`account_id`);--> statement-breakpoint
CREATE INDEX `contract_end_idx` ON `contract` (`status`,`end_date`);--> statement-breakpoint
CREATE INDEX `deal_stage_idx` ON `deal` (`stage_id`);--> statement-breakpoint
CREATE INDEX `deal_org_idx` ON `deal` (`organization_id`);--> statement-breakpoint
CREATE INDEX `deal_owner_idx` ON `deal` (`owner_id`);--> statement-breakpoint
CREATE INDEX `deal_source_account_idx` ON `deal` (`source_account_id`);--> statement-breakpoint
CREATE INDEX `deal_stakeholder_contact_idx` ON `deal_stakeholder` (`contact_id`);--> statement-breakpoint
CREATE INDEX `handoff_status_idx` ON `handoff_brief` (`status`);--> statement-breakpoint
CREATE INDEX `lead_owner_idx` ON `lead` (`owner_id`);--> statement-breakpoint
CREATE INDEX `lead_status_idx` ON `lead` (`status`);--> statement-breakpoint
CREATE INDEX `onboarding_task_account_idx` ON `onboarding_task` (`account_id`);--> statement-breakpoint
CREATE INDEX `onboarding_task_due_idx` ON `onboarding_task` (`status`,`owner_type`,`due_at`);--> statement-breakpoint
CREATE INDEX `pkg_task_tpl_package_idx` ON `package_task_template` (`package_id`);--> statement-breakpoint
CREATE INDEX `pipeline_stage_position_idx` ON `pipeline_stage` (`position`);--> statement-breakpoint
CREATE INDEX `quote_deal_idx` ON `proposal_quote` (`deal_id`);--> statement-breakpoint
CREATE INDEX `touchpoint_account_idx` ON `touchpoint_log` (`account_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `account_userId_idx` ON `account` (`user_id`);--> statement-breakpoint
CREATE INDEX `session_userId_idx` ON `session` (`user_id`);--> statement-breakpoint
CREATE INDEX `verification_identifier_idx` ON `verification` (`identifier`);