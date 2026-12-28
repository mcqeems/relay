import type { Actions, PageServerLoad } from './$types';
import { canEditPipeline, requireUser } from '#lib/server/authz.ts';
import {
	createDealAction,
	deleteDealAction,
	moveDealAction,
	updateDealAction
} from '#lib/server/domain/pipeline/dealActions.ts';
import {
	createContactAction,
	deleteContactAction,
	updateOrganizationAction
} from '#lib/server/domain/pipeline/organizationActions.ts';
import {
	loadOrganizationPipeline,
	requireOrganizationId
} from '#lib/server/domain/pipeline/queries.ts';
import {
	createQuoteAction,
	deleteQuoteAction,
	updateQuoteStatusAction
} from '#lib/server/domain/pipeline/quoteActions.ts';

export const load: PageServerLoad = async (event) => {
	const currentUser = requireUser(event);
	const organizationId = requireOrganizationId(event.params.orgId);
	const pipeline = await loadOrganizationPipeline(organizationId);

	return {
		canEdit: canEditPipeline(currentUser.role),
		...pipeline
	};
};

export const actions: Actions = {
	createDeal: (event) => createDealAction(event, requireOrganizationId(event.params.orgId)),
	moveDeal: moveDealAction,
	updateDeal: updateDealAction,
	deleteDeal: deleteDealAction,
	createQuote: createQuoteAction,
	updateQuoteStatus: updateQuoteStatusAction,
	deleteQuote: deleteQuoteAction,
	updateOrg: updateOrganizationAction,
	createContact: createContactAction,
	deleteContact: deleteContactAction
};
