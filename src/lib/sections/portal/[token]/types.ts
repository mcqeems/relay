import type { RequirementType, TaskOwnerType, TaskStatus } from '#lib/shared/enums.ts';

export type { RequirementType, TaskOwnerType, TaskStatus };

export type PortalAccountStatus = 'onboarding' | 'blocked_by_client' | 'active';

export type PortalTask = {
	id: number;
	title: string;
	ownerType: TaskOwnerType;
	requirementType: RequirementType;
	status: TaskStatus;
	dueAt: string;
	submittedUrl: string | null;
	submittedText: string | null;
	position: number;
	isOverdue: boolean;
};

export type PortalBlocker = {
	taskId: number;
	title: string;
};

export type PortalData = {
	account: {
		organizationName: string;
		packageName: string | null;
		accountManagerName: string | null;
		status: PortalAccountStatus;
		slaTargetDays: number;
	};
	tasks: PortalTask[];
	activeBlockers: PortalBlocker[];
	progress: {
		total: number;
		completed: number;
		submitted: number;
	};
};
