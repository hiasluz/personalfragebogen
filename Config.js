/**
 * Zentrale Konstanten und Config-Zugriff Personalfragebogen-Intake.
 * Sheet-/Drive-/Lohn-IDs und Reply-To nur aus Script Properties (keine Secrets im Repo).
 */

const SHEET_EINLADUNGEN = 'Einladungen';
const SHEET_ANTWORTEN = 'Antworten';

/** Token-Gültigkeit in Tagen */
const TOKEN_TTL_DAYS = 14;

/** Soft Rate-Limit: Requests pro Token-Hash / Fenster */
const RATE_LIMIT_MAX = 60;
const RATE_LIMIT_WINDOW_SEC = 300;

/** @enum {string} */
const EINLADUNGS_PROFIL = Object.freeze({
	SV_PFLICHTIG: 'sv_pflichtig',
	GERINGFUEGIG: 'geringfuegig',
	KURZFRISTIG: 'kurzfristig',
	SCHUELERPRAKTIKUM: 'schuelerpraktikum',
});

/** @enum {string} */
const INVITE_STATUS = Object.freeze({
	OFFEN: 'offen',
	ENTWURF: 'entwurf',
	EINGEGANGEN: 'eingegangen',
	UEBERNOMMEN: 'uebernommen',
	ABGELAUFEN: 'abgelaufen',
	WIDERRUFEN: 'widerrufen',
});

/** Spalten Einladungen (1-basiert) */
const COL_E = Object.freeze({
	ID: 1,
	TOKEN_HASH: 2,
	INVITE_EMAIL: 3,
	PROFIL: 4,
	DISPLAY_NAME: 5,
	NOTE: 6,
	STATUS: 7,
	CREATED_AT: 8,
	EXPIRES_AT: 9,
	SUBMITTED_AT: 10,
	DRIVE_FOLDER_ID: 11,
	MISSING_NACHWEIS: 12,
	PERSONAL_NR: 13,
	CREATED_BY: 14,
	REVOKED_AT: 15,
	RENEWED_AT: 16,
	HR_NOTIFIED: 17,
});

/** Spalten Antworten (1-basiert) */
const COL_A = Object.freeze({
	ID: 1,
	PAYLOAD_JSON: 2,
	UPDATED_AT: 3,
	SIGNATURE_FILE_ID: 4,
	SIGNATURE_GUARDIAN_FILE_ID: 5,
	SUMMARY_FILE_ID: 6,
	UPLOAD_IDS_JSON: 7,
});

const EINLADUNGEN_HEADERS = [
	'invitationId',
	'tokenHash',
	'inviteEmail',
	'einladungsProfil',
	'displayName',
	'note',
	'status',
	'createdAt',
	'expiresAt',
	'submittedAt',
	'driveFolderId',
	'missingNachweis',
	'personalNr',
	'createdBy',
	'revokedAt',
	'renewedAt',
	'hrNotified',
];

const ANTWORTEN_HEADERS = [
	'invitationId',
	'payloadJson',
	'updatedAt',
	'signatureFileId',
	'signatureGuardianFileId',
	'summaryFileId',
	'uploadFileIdsJson',
];

/**
 * @returns {GoogleAppsScript.Properties.Properties}
 */
function getProps_() {
	return PropertiesService.getScriptProperties();
}

/**
 * @param {string} key
 * @param {string} [label]
 * @returns {string}
 */
function requireScriptProperty_(key, label) {
	const value = String(getProps_().getProperty(key) || '').trim();
	if (!value) {
		throw new Error('Script Property fehlt: ' + (label || key));
	}
	return value;
}

/**
 * @returns {string}
 */
function getIntakeSpreadsheetId_() {
	return requireScriptProperty_('INTAKE_SPREADSHEET_ID', 'INTAKE_SPREADSHEET_ID');
}

/**
 * @returns {string}
 */
function getIntakeDriveRootId_() {
	return requireScriptProperty_('INTAKE_DRIVE_ROOT_ID', 'INTAKE_DRIVE_ROOT_ID');
}

/**
 * @returns {string}
 */
function getLohnSpreadsheetId_() {
	return requireScriptProperty_('LOHN_SPREADSHEET_ID', 'LOHN_SPREADSHEET_ID');
}

/**
 * @returns {string}
 */
function getLohnDriveParentId_() {
	return requireScriptProperty_('LOHN_DRIVE_PARENT_ID', 'LOHN_DRIVE_PARENT_ID');
}

/**
 * @returns {string}
 */
function getFormReplyToEmail_() {
	const fromProp = String(getProps_().getProperty('FORM_REPLY_TO_EMAIL') || '').trim();
	return fromProp || 'hr@example.org';
}

/**
 * @returns {string[]}
 */
function getHrAllowlist_() {
	const raw = getProps_().getProperty('HR_ALLOWLIST') || '';
	return raw
		.split(/[,;\s]+/)
		.map((e) => e.trim().toLowerCase())
		.filter(Boolean);
}

/**
 * Deployment-ID aus Web-App-URL extrahieren.
 * Standard: …/macros/s/{id}/…
 * Workspace: …/a/macros/{domain}/s/{id}/…
 * @param {string} url
 * @returns {string}
 */
function extractWebAppDeploymentId_(url) {
	const s = String(url || '');
	const workspaceMatch = s.match(/\/a\/macros\/[^/]+\/s\/([^/?#]+)/i);
	if (workspaceMatch) {
		return workspaceMatch[1];
	}
	const standardMatch = s.match(/\/macros\/s\/([^/?#]+)/i);
	return standardMatch ? standardMatch[1] : '';
}

/**
 * Immer die Public-Form-/exec-URL — nie ScriptApp.getService().getUrl()
 * (liefert auf dem HR-Deploy die HR-URL) und nie die HR-Dashboard-URL.
 * @returns {string}
 */
function getPublicWebAppUrl_() {
	const url = requireScriptProperty_('PUBLIC_WEBAPP_URL', 'PUBLIC_WEBAPP_URL').replace(/\/+$/, '');
	const hrUrl = String(getProps_().getProperty('HR_DASHBOARD_URL') || '').trim();
	const publicId = extractWebAppDeploymentId_(url);
	const hrId = extractWebAppDeploymentId_(hrUrl);
	if (!publicId || (hrId && publicId === hrId)) {
		throw new Error('PUBLIC_WEBAPP_URL ungültig oder zeigt auf HR-Deploy');
	}
	return url;
}

/**
 * @returns {string}
 */
function getHrDashboardUrl_() {
	const url = requireScriptProperty_('HR_DASHBOARD_URL', 'HR_DASHBOARD_URL').replace(/\/+$/, '');
	const publicUrl = String(getProps_().getProperty('PUBLIC_WEBAPP_URL') || '').trim();
	const publicId = extractWebAppDeploymentId_(publicUrl);
	const hrId = extractWebAppDeploymentId_(url);
	if (!hrId || (publicId && hrId === publicId)) {
		throw new Error('HR_DASHBOARD_URL ungültig oder zeigt auf Public-Deploy');
	}
	return url;
}

/**
 * Magic Link nur mit Public-Form-Basis.
 * @param {string} rawToken
 * @returns {string}
 */
function buildMagicLink_(rawToken) {
	const base = getPublicWebAppUrl_().replace(/\/+$/, '');
	return base + '?t=' + encodeURIComponent(String(rawToken || ''));
}
