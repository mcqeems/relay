import type { Actions, PageServerLoad } from './$types';
import { submitRequirementAction } from '#lib/server/domain/portal/actions.ts';
import { loadPortalAccountData } from '#lib/server/domain/portal/queries.ts';

export const load: PageServerLoad = async (event) => {
	event.setHeaders({
		'cache-control': 'private, no-store',
		'referrer-policy': 'no-referrer',
		'x-robots-tag': 'noindex, nofollow'
	});

	return loadPortalAccountData(event.params.token);
};

export const actions: Actions = {
	submitRequirement: submitRequirementAction
};
