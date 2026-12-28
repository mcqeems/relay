import type { Actions, PageServerLoad } from './$types';
import { canEditOnboarding, requireUser } from '#lib/server/authz.ts';
import {
	createContractAction,
	createExpansionAction,
	updateContractStatusAction
} from '#lib/server/domain/accounts/contractActions.ts';
import {
	addTouchpointAction,
	deleteTouchpointAction
} from '#lib/server/domain/accounts/healthActions.ts';
import {
	rotatePortalTokenAction,
	togglePortalAction,
	updateAccountAction
} from '#lib/server/domain/accounts/overviewActions.ts';
import { loadAccountDetail } from '#lib/server/domain/accounts/queries.ts';
import {
	addBlockerAction,
	createTaskAction,
	deleteTaskAction,
	resolveBlockerAction,
	updateTaskStatusAction
} from '#lib/server/domain/accounts/taskActions.ts';

export const load: PageServerLoad = async (event) => {
	const currentUser = requireUser(event);
	const detail = await loadAccountDetail(event.params.id, event.url.origin);

	return {
		canEdit: canEditOnboarding(currentUser.role),
		...detail
	};
};

export const actions: Actions = {
	togglePortal: togglePortalAction,
	rotatePortalToken: rotatePortalTokenAction,
	updateAccount: updateAccountAction,
	createTask: createTaskAction,
	updateTaskStatus: updateTaskStatusAction,
	deleteTask: deleteTaskAction,
	addBlocker: addBlockerAction,
	resolveBlocker: resolveBlockerAction,
	addTouchpoint: addTouchpointAction,
	deleteTouchpoint: deleteTouchpointAction,
	createContract: createContractAction,
	updateContractStatus: updateContractStatusAction,
	createExpansion: createExpansionAction
};
