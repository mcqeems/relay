import type { Actions, PageServerLoad } from './$types';
import { requireUser } from '#lib/server/authz.ts';
import {
	addStakeholderAction,
	approveBriefAction,
	removeStakeholderAction,
	requestClarificationAction,
	saveOrSubmitBriefAction
} from '#lib/server/domain/handoff/actions.ts';
import { loadHandoffQueue } from '#lib/server/domain/handoff/queries.ts';

export const load: PageServerLoad = async (event) => {
	const currentUser = requireUser(event);
	return loadHandoffQueue(currentUser.role);
};

export const actions: Actions = {
	saveBrief: (event) => saveOrSubmitBriefAction(event, 'draft'),
	submitBrief: (event) => saveOrSubmitBriefAction(event, 'submit'),
	approveBrief: approveBriefAction,
	requestClarification: requestClarificationAction,
	addStakeholder: addStakeholderAction,
	removeStakeholder: removeStakeholderAction
};
