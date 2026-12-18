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
	const emptyRow = findFirstEmptyPersonalNrRow_(sheet);
	const rowData = buildMitarbeiterRow_(personalNr, payload, invite, hrOverrides || {});
	const writtenRow = blankMitarbeiterGrunddatenCols_(rowData.slice());
	let targetRow = emptyRow;
	if (targetRow) {
		sheet.getRange(targetRow, 1, 1, writtenRow.length).setValues([writtenRow]);
	} else {
		sheet.appendRow(writtenRow);
		targetRow = sheet.getLastRow();
	}
	writeMitarbeiterFragebogenCols_(sheet, targetRow, payload, invite);

	try {
		const ab = new Date();
		histSeedLiteFromMitarbeiterRow_(lohnSs, rowData, ab);
		histSeedLiteGrunddaten_(lohnSs, personalNr, payload, invite, hrOverrides || {}, ab);
	} catch (err) {
		console.error('Hist-Seed Übernahme fehlgeschlagen');
	}
	copyGrunddatenFormulasFromRow2_(sheet, targetRow);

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
 * Spaltenlayout analog löhne/mitarbeiter.js submitData (A–…).
 * @param {number} personalNr
 * @param {Object} form
 * @param {Object} invite
 * @param {Object} hr
 * @returns {unknown[]}
 */
function buildMitarbeiterRow_(personalNr, form, invite, hr) {
	const mehrfach = form.mehrfachbeschaeftigung === 'ja' ? 'ja' : (form.mehrfachbeschaeftigung || '');
	const aelter23 = computeAelter23_(form.gebDatum);
	const rv = resolveRvFlag_(form, invite.einladungsProfil, hr);
	// AG-only: PGS, Wochenstunden, Eintritt/Ende — aus hrOverrides, nicht aus Bewerber-Formular
	return [
		personalNr,
		form.vorname || '',
		form.name || '',
		form.anrede || '',
		form.strasse || '',
		form.hausnr || '',
		form.plz || '',
		form.ort || '',
		form.krankenkasse || '',
		form.bank || '',
		normalizeKirchenzug_(form.kirchenzug || ''),
		hr.lohnst || form.lohnst || '',
		hr.personengruppenschluessel || defaultPgs_(invite.einladungsProfil),
		hr.kst || form.kst || '',
		hr.ersteintritt || form.ersteintritt || '',
		hr.ende1 || form.ende1 || '',
		hr.beginn2 || form.beginn2 || '',
		hr.ende2 || form.ende2 || '',
		form.versnr || '',
		form.steuerkl || '',
		hr.kfBetrag || form.kfBetrag || '',
		mehrfach,
		aelter23,
		form.namenGeb || '',
		form.gebDatum || '',
		form.steuerIdentnr || '',
		form.telefonnr || '',
		form.tel2 || '',
		form.email || '',
		hr.sk || form.sk || form.steuerkl || '',
		form.kfb || hr.kfb || '',
		hr.kv || form.kv || defaultKv_(invite.einladungsProfil),
		rv,
		hr.av || form.av || defaultAv_(invite.einladungsProfil),
		hr.pv || form.pv || defaultPv_(invite.einladungsProfil),
		hr.pvz || form.pvz || '',
		hr.pva || form.pva || '',
		hr.stundenWoche || '',
		hr.lohnabrechnung || form.lohnabrechnung || '',
	];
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
 * @param {Object} form
 * @param {string} profil
 * @param {Object} hr
 * @returns {string}
 */
function resolveRvFlag_(form, profil, hr) {
	if (hr.rv) {
		return hr.rv;
	}
	if (profil === EINLADUNGS_PROFIL.GERINGFUEGIG && form.rvBefreiung === 'ja') {
		return 'befreit';
	}
	if (profil === EINLADUNGS_PROFIL.SCHUELERPRAKTIKUM) {
		return '';
	}
	return form.rv || 'pflicht';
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

function defaultKv_(profil) {
	return profil === EINLADUNGS_PROFIL.GERINGFUEGIG ? 'pauschal' : '';
}

function defaultAv_(profil) {
	return profil === EINLADUNGS_PROFIL.GERINGFUEGIG || profil === EINLADUNGS_PROFIL.KURZFRISTIG ? 'frei' : '';
}

function defaultPv_(profil) {
	return profil === EINLADUNGS_PROFIL.GERINGFUEGIG ? '' : '';
}

/**
 * Mitarbeiter-Spalten, die nur noch Hist_Grunddaten sind (1-basiert).
 * @type {readonly number[]}
 */
const MITARBEITER_GRUNDDATEN_COLS_ = Object.freeze([
	15, 19, 25, 26,
	59, 60, 62, 63, 64, 65, 66, 67, 68,
	70, 71, 72, 73, 74, 75, 76, 77, 78,
]);

/**
 * @param {unknown[]} rowData 0-basiert
 * @returns {unknown[]}
 */
function blankMitarbeiterGrunddatenCols_(rowData) {
	const copy = (rowData || []).slice();
	MITARBEITER_GRUNDDATEN_COLS_.forEach(function (col1) {
		const idx = col1 - 1;
		if (idx >= 0) {
			copy[idx] = '';
		}
	});
	return copy;
}

/**
 * Lookup-Formeln von Mitarbeiter-Zeile 2 auf neue Zeile (Grunddaten-Spalten).
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @param {number} targetRow
 */
function copyGrunddatenFormulasFromRow2_(sheet, targetRow) {
	if (!sheet || targetRow < 3) {
		return;
	}
	MITARBEITER_GRUNDDATEN_COLS_.forEach(function (col) {
		const src = sheet.getRange(2, col);
		if (src.getFormula()) {
			src.copyTo(
				sheet.getRange(targetRow, col),
				SpreadsheetApp.CopyPasteType.PASTE_FORMULA,
				false
			);
		}
	});
}

/**
 * Mitarbeiter BG–BY (1-basiert) — analog löhne MITARBEITER_COL / MitarbeiterFragebogen.js.
 * Personfeste Fragebogen-Stammdaten → Hist_Grunddaten (nicht Mitarbeiter-Werte).
 * Hier nur Nicht-Grunddaten: Familienstand, Führerscheine, Notfall, KV_Art.
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @param {number} rowIndex
 * @param {Object} form
 * @param {Object} invite
 */
function writeMitarbeiterFragebogenCols_(sheet, rowIndex, form, invite) {
	if (!sheet || !rowIndex) {
		return;
	}
	const data = form || {};
	const COL = {
		FAMILIENSTAND: 18,
		FUEHRERSCHEINE: 48,
		NOTFALL: 47,
		KV_ART: 69,
		EXTRA: 77,
	};

	if (sheet.getMaxColumns() < COL.EXTRA) {
		sheet.insertColumnsAfter(sheet.getMaxColumns(), COL.EXTRA - sheet.getMaxColumns());
	}

	if (data.familienstand) {
		sheet.getRange(rowIndex, COL.FAMILIENSTAND).setValue(String(data.familienstand).trim());
	}
	if (data.kvArt) {
		sheet.getRange(rowIndex, COL.KV_ART).setValue(String(data.kvArt).trim());
	}

	if (Array.isArray(data.fuehrerscheinklassen) && data.fuehrerscheinklassen.length) {
		const fs = data.fuehrerscheinklassen.map((x) => String(x || '').trim()).filter(Boolean).join(', ');
		if (fs) {
			sheet.getRange(rowIndex, COL.FUEHRERSCHEINE).setValue(fs);
		}
	}
	if (data.notfallkontaktName || data.notfallkontaktTel) {
		const nk = [data.notfallkontaktName, data.notfallkontaktTel]
			.map((x) => String(x || '').trim())
			.filter(Boolean)
			.join(' · ');
		if (nk) {
			sheet.getRange(rowIndex, COL.NOTFALL).setValue(nk);
		}
	}
}
