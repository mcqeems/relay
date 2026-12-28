import type { Actions, PageServerLoad } from './$types';
import { canEditPipeline, requireUser } from '#lib/server/authz.ts';
import { createDealAction } from '#lib/server/domain/pipeline/dealActions.ts';
import {
	convertLeadAction,
	createLeadAction,
	updateLeadStatusAction
} from '#lib/server/domain/pipeline/leadActions.ts';
import { createOrganizationAction } from '#lib/server/domain/pipeline/organizationActions.ts';
import { loadPipelineOverview } from '#lib/server/domain/pipeline/queries.ts';

export const load: PageServerLoad = async (event) => {
	const currentUser = requireUser(event);
	const overview = await loadPipelineOverview();

	return {
		canEdit: canEditPipeline(currentUser.role),
		...overview
	};
};

export const actions: Actions = {
	createDeal: (event) => createDealAction(event),
	createOrg: createOrganizationAction,
	createLead: createLeadAction,
	updateLeadStatus: updateLeadStatusAction,
	convertLead: convertLeadAction
};
