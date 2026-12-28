import type { RequirementType, TaskOwnerType, UserRole } from '#lib/shared/enums.ts';

export type { RequirementType, TaskOwnerType, UserRole };

export type StageRow = {
	id: number;
	name: string;
	slug: string;
	position: number;
	requiresQuote: boolean;
	isClosedWon: boolean;
	isClosedLost: boolean;
	defaultProbability: number;
	dealCount: number;
};

export type TaskTemplateRow = {
	id: number;
	packageId: number;
	title: string;
	ownerType: TaskOwnerType;
	requirementType: RequirementType;
	dueOffsetDays: number;
	position: number;
};

export type ServicePackageRow = {
	id: number;
	name: string;
	description: string;
	defaultSlaDays: number;
	dealCount: number;
	accountCount: number;
	briefCount: number;
	templates: TaskTemplateRow[];
};

export type SlaPolicyRow = {
	id: number;
	name: string;
	handoffReviewHours: number;
	onboardingTargetDays: number;
	clientDueGraceDays: number;
	renewalWindowDays: number;
	inactivityHealthDays: number;
	updatedAt: string;
};

export type UserSettingsRow = {
	id: string;
	name: string;
	email: string;
	role: UserRole;
	image: string | null;
	createdAt: string;
};
