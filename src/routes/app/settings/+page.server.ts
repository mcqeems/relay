import type { Actions, PageServerLoad } from './$types';
import { requireRole } from '#lib/server/authz.ts';
import {
	createPackageAction,
	createTemplateAction,
	deletePackageAction,
	deleteTemplateAction,
	updatePackageAction,
	updateTemplateAction
} from '#lib/server/domain/settings/packageActions.ts';
import { loadSettingsData } from '#lib/server/domain/settings/queries.ts';
import {
	updateSlaPolicyAction,
	updateUserRoleAction
} from '#lib/server/domain/settings/slaAndUserActions.ts';
import {
	createStageAction,
	deleteStageAction,
	updateStageAction
} from '#lib/server/domain/settings/stageActions.ts';

export const load: PageServerLoad = async (event) => {
	requireRole(event, ['admin']);
	return loadSettingsData();
};

export const actions: Actions = {
	createStage: createStageAction,
	updateStage: updateStageAction,
	deleteStage: deleteStageAction,
	createPackage: createPackageAction,
	updatePackage: updatePackageAction,
	deletePackage: deletePackageAction,
	createTemplate: createTemplateAction,
	updateTemplate: updateTemplateAction,
	deleteTemplate: deleteTemplateAction,
	updateSlaPolicy: updateSlaPolicyAction,
	updateUserRole: updateUserRoleAction
};
