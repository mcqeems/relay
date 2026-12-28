export class DomainRuleError extends Error {
	status: number;

	constructor(status: number, message: string) {
		super(message);
		this.status = status;
	}
}

function getMysqlErrorCode(err: unknown): string | undefined {
	if (!err || typeof err !== 'object') return undefined;
	const candidate = err as { code?: string; cause?: { code?: string } };
	return candidate.code ?? candidate.cause?.code;
}

export function isDuplicateEntryError(err: unknown): boolean {
	return getMysqlErrorCode(err) === 'ER_DUP_ENTRY';
}

export function isForeignKeyConstraintError(err: unknown): boolean {
	const code = getMysqlErrorCode(err);
	return code === 'ER_ROW_IS_REFERENCED_2' || code === 'ER_ROW_IS_REFERENCED';
}

export function getErrorMessage(err: unknown, fallback: string): string {
	return err instanceof Error && err.message ? err.message : fallback;
}
