/**
 * Übernahme → löhne Mitarbeiter + Hist-Seed + Drive-Move.
 */

/**
 * @param {string} invitationId
 * @param {Object} hrOverrides
 * @returns {{ok: boolean, personalNr?: number, error?: string, moved?: number}}
 */
function uebernehmenZuMitarbeiter_(invitationId, hrOverrides) {
	const found = findInvitationById_(invitationId);
	if (!found) {
		return { ok: false, error: 'not_found' };
	}
	const invite = found.invite;
	if (invite.status !== INVITE_STATUS.EINGEGANGEN) {
		return { ok: false, error: 'status' };
	}
	const antwort = getAntwort_(invitationId);
	const payload = antwort.payload || {};
	if (!payload.vorname || !payload.name) {
		return { ok: false, error: 'payload' };
	}

	const lohnSs = SpreadsheetApp.openById(getLohnSpreadsheetId_());
	const sheet = lohnSs.getSheetByName('Mitarbeiter');
	if (!sheet) {
		return { ok: false, error: 'kein_mitarbeiter_blatt' };
	}

	const personalNr = getNextPersonalNrFromSheet_(sheet);
	const hr = hrOverrides || {};
	const targetRow = findFirstEmptyPersonalNrRow_(sheet) || sheet.getLastRow() + 1;

	// Werte gehören in Hist_*; schlägt das fehl, bleibt die Einladung offen.
	histSeedNeuanlage_(lohnSs, personalNr, payload, invite, hr);
	writeMitarbeiterFormelZeile_(sheet, targetRow, personalNr, payload);

	let moved = 0;
	try {
		const target = resolveMitarbeiterDriveFolder_(personalNr, payload.vorname);
		moved = moveFolderContents_(invite.driveFolderId, target);
	} catch (err2) {
		console.error('Drive-Move Übernahme fehlgeschlagen');
	}

	updateInvitationFields_(found.row, {
		status: INVITE_STATUS.UEBERNOMMEN,
		personalNr: personalNr,
	});

	return { ok: true, personalNr: personalNr, moved: moved };
}

/**
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @returns {number}
 */
function getNextPersonalNrFromSheet_(sheet) {
	const lastRow = sheet.getLastRow();
	if (lastRow < 2) {
		return 1;
	}
	const values = sheet.getRange(2, 1, lastRow, 1).getValues();
	let max = 0;
	values.forEach((row) => {
		const n = Number(row[0]);
		if (!isNaN(n) && n > max) {
			max = n;
		}
	});
	return max + 1;
}

/**
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @returns {number|null} 1-based row
 */
function findFirstEmptyPersonalNrRow_(sheet) {
	const lastRow = sheet.getLastRow();
	if (lastRow < 1) {
		return 2;
	}
	const values = sheet.getRange(1, 1, lastRow, 1).getValues();
	for (let i = 1; i < values.length; i++) {
		if (!values[i][0]) {
			return i + 1;
		}
	}
	return null;
}

/**
 * @param {string|Date} gebDatum
 * @returns {string}
 */
function computeAelter23_(gebDatum) {
	if (!gebDatum) {
		return '';
	}
	const d = gebDatum instanceof Date ? gebDatum : new Date(gebDatum);
	if (isNaN(d.getTime())) {
		return '';
	}
	const now = new Date();
	let age = now.getFullYear() - d.getFullYear();
	const m = now.getMonth() - d.getMonth();
	if (m < 0 || (m === 0 && now.getDate() < d.getDate())) {
		age--;
	}
	return age >= 23 ? 'ja' : 'nein';
}

/**
 * @param {string} profil
 * @returns {string}
 */
function defaultPgs_(profil) {
	if (profil === EINLADUNGS_PROFIL.GERINGFUEGIG) {
		return '109';
	}
	if (profil === EINLADUNGS_PROFIL.KURZFRISTIG) {
		return '110';
	}
	if (profil === EINLADUNGS_PROFIL.SCHUELERPRAKTIKUM) {
		return '';
	}
	return '101';
}

/** Spalte AL (Arbeitstage): Vorlage in Zeile 2 ist eine Altformel. */
const MITARBEITER_COL_ARBEITSTAGE_ = 38;
/** Spalte W (>=23 Jahre): fester Wert, keine Formel. */
const MITARBEITER_COL_AELTER23_ = 23;

/**
 * Neue Mitarbeiter-Zeile: Personalnr, >=23 und die Formeln aus Zeile 2.
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @param {number} targetRow
 * @param {number} personalNr
 * @param {Object} form
 */
function writeMitarbeiterFormelZeile_(sheet, targetRow, personalNr, form) {
	if (targetRow > sheet.getMaxRows()) {
		sheet.insertRowsAfter(sheet.getMaxRows(), targetRow - sheet.getMaxRows());
	}
	const columns = sheet.getLastColumn();
	const formulas = sheet.getRange(2, 1, 1, columns).getFormulasR1C1()[0];
	formulas.forEach((formula, index) => {
		const col = index + 1;
		if (formula && col !== MITARBEITER_COL_ARBEITSTAGE_) {
			sheet.getRange(targetRow, col).setFormulaR1C1(formula);
		}
	});
	sheet.getRange(targetRow, 1).setValue(personalNr);
	sheet.getRange(targetRow, MITARBEITER_COL_AELTER23_).setValue(computeAelter23_(form.gebDatum));
}
