/**
 * Einmal-Setup: Sheets, Pepper, optionale Properties.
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
	if (!props.getProperty('INTAKE_SPREADSHEET_ID')) {
		props.setProperty('INTAKE_SPREADSHEET_ID', INTAKE_SPREADSHEET_ID);
	}
	if (!props.getProperty('INTAKE_DRIVE_ROOT_ID')) {
		props.setProperty('INTAKE_DRIVE_ROOT_ID', INTAKE_DRIVE_ROOT_ID);
	}
	if (!props.getProperty('PUBLIC_WEBAPP_URL')) {
		props.setProperty('PUBLIC_WEBAPP_URL', PUBLIC_WEBAPP_URL_DEFAULT);
	}
	if (!props.getProperty('HR_DASHBOARD_URL')) {
		props.setProperty('HR_DASHBOARD_URL', HR_DASHBOARD_URL_DEFAULT);
	}

	return {
		ok: true,
		message: 'Intake Sheet + Pepper bereit. Bitte HR_ALLOWLIST setzen (setHrAllowlist / Editor oder clasp run).',
		pepperSet: !!props.getProperty('TOKEN_PEPPER'),
	};
}
