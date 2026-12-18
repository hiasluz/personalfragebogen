/** Favicon (WordPress Crop, wie pickandscan). */
const FAVICON_URL =
	'https://luzernenhof.de/wp-content/uploads/2025/12/cropped-22aec93e-5e97-4393-8e0e-dce98d950f30-32x32.png';

/**
 * Entry: Public Form (?t=) oder HR-Dashboard — je nach Deployment-URL.
 * @param {GoogleAppsScript.Events.DoGet} e
 * @returns {GoogleAppsScript.HTML.HtmlOutput}
 */
function doGet(e) {
	const params = (e && e.parameter) || {};
	const token = String(params.t || '').trim();
	const surface = resolveDoGetSurface_(e);

	if (surface === 'hr') {
		return serveHrDashboard_(e);
	}

	if (token) {
		return servePublicForm_(token);
	}

	return servePublicError_();
}

/**
 * Public-Form vs HR anhand Request-Deploy-URL (getService) vs Config.
 * Fallback: ?view=hr nur wenn Request nicht klar Public-Deploy ist.
 * @param {GoogleAppsScript.Events.DoGet} e
 * @returns {'hr'|'public'}
 */
function resolveDoGetSurface_(e) {
	const params = (e && e.parameter) || {};
	const view = String(params.view || '').trim().toLowerCase();
	const requestId = extractWebAppDeploymentId_(getRequestWebAppUrl_());
	const publicId = extractWebAppDeploymentId_(getPublicWebAppUrl_());
	const hrId = extractWebAppDeploymentId_(getHrDashboardUrl_());

	if (requestId && hrId && requestId === hrId) {
		return 'hr';
	}
	if (requestId && publicId && requestId === publicId) {
		return 'public';
	}

	if (view === 'hr') {
		return 'hr';
	}

	return 'public';
}

/**
 * Nur für doGet-Routing: welche Deploy-URL gerade bedient.
 * NIEMALS für Magic Links nutzen — dafür buildMagicLink_ / getPublicWebAppUrl_.
 * @returns {string}
 */
function getRequestWebAppUrl_() {
	try {
		return ScriptApp.getService().getUrl() || '';
	} catch (err) {
		return '';
	}
}

/**
 * @param {string} filename
 * @returns {string}
 */
function include(filename) {
	return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * @returns {GoogleAppsScript.HTML.HtmlOutput}
 */
function servePublicError_() {
	return HtmlService.createTemplateFromFile('ErrorPage')
		.evaluate()
		.setTitle('Personalfragebogen')
		.setFaviconUrl(FAVICON_URL)
		.setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
		.addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * @param {string} token
 * @returns {GoogleAppsScript.HTML.HtmlOutput}
 */
function servePublicForm_(token) {
	const access = resolveTokenAccess_(token);
	if (!access.ok) {
		return servePublicError_();
	}

	const template = HtmlService.createTemplateFromFile('PublicForm');
	template.token = token;
	template.profil = access.invite.einladungsProfil;
	template.displayName = access.invite.displayName || '';
	template.status = access.invite.status;
	template.defaultFormEmail = getFormReplyToEmail_();
	return template
		.evaluate()
		.setTitle('Personalfragebogen — Luzernenhof')
		.setFaviconUrl(FAVICON_URL)
		.setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
		.addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * @param {GoogleAppsScript.Events.DoGet} [e]
 * @returns {GoogleAppsScript.HTML.HtmlOutput}
 */
function serveHrDashboard_(e) {
	const email = Session.getActiveUser().getEmail();
	if (!email || !isHrUser_(email)) {
		return HtmlService.createHtmlOutput(
			'<p style="font-family:Manrope,sans-serif;padding:2rem">Kein Zugriff. Bitte mit freigeschaltetem Google-Konto anmelden.</p>',
		)
			.setTitle('HR — kein Zugriff')
			.setFaviconUrl(FAVICON_URL);
	}

	const params = (e && e.parameter) || {};
	const template = HtmlService.createTemplateFromFile('HrDashboard');
	template.hrEmail = email;
	template.focusInvitationId = String(params.invitationId || '').trim();
	return template
		.evaluate()
		.setTitle('Personalfragebogen — HR')
		.setFaviconUrl(FAVICON_URL)
		.setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
		.addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * clasp-run / Editor Wrapper — nicht für anonyme Web-App.
 * @returns {{ok: boolean, message: string}}
 */
function bootstrapIntake() {
	assertSetupCaller_();
	return bootstrapIntake_();
}

/**
 * Health-Check für clasp run / MCP (kein Secret-Inhalt).
 * @returns {string}
 */
function testGasMcpPing() {
	return 'personalfragebogen-ok';
}

/**
 * HR_ALLOWLIST lesen — nur Allowlist-Mitglieder (clasp run / HR-Session).
 * @returns {string[]}
 */
function getHrAllowlistPublic() {
	assertHr_();
	return getHrAllowlist_();
}
