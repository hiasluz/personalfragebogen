/**
 * Einmal-Setup: Sheets, Pepper.
 * Ressourcen-IDs und URLs liegen in Script Properties (siehe README).
 * @returns {{ok: boolean, message: string, pepperSet: boolean}}
 */
function bootstrapIntake_() {
	ensureTokenPepper_();

	const ss = getIntakeSpreadsheet_();
	const legacy = ss.getSheetByName('Tabellenblatt1') || ss.getSheetByName('Sheet1');
	if (legacy && !ss.getSheetByName(SHEET_EINLADUNGEN)) {
		legacy.setName(SHEET_EINLADUNGEN);
	}

	getEinladungenSheet_();
	getAntwortenSheet_();

	const junk = ss.getSheetByName('Sheet1') || ss.getSheetByName('Tabellenblatt1');
	if (junk && junk.getName() !== SHEET_EINLADUNGEN && ss.getSheets().length > 1) {
		try {
			ss.deleteSheet(junk);
		} catch (err) {
			// behalten wenn nicht löschbar
		}
	}

	const props = getProps_();
	return {
		ok: true,
		message:
			'Intake Sheet + Pepper bereit. Script Properties prüfen: INTAKE_*, LOHN_*, FORM_REPLY_TO_EMAIL, HR_ALLOWLIST, PUBLIC_WEBAPP_URL, HR_DASHBOARD_URL.',
		pepperSet: !!props.getProperty('TOKEN_PEPPER'),
	};
}
