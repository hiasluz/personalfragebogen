/**
 * Schlanker Hist_-Seed für Neuanlage (ohne löhne-Library).
 * Schreibt Initialzeilen in Hist_*-Blätter falls vorhanden.
 */

const HIST_END_DATE_LITE = new Date(9999, 11, 31);

/**
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 * @param {unknown[]} maRow 0-basiert analog submitData
 * @param {Date} gueltigAb
 */
function histSeedLiteFromMitarbeiterRow_(ss, maRow, gueltigAb) {
	const personalnr = maRow[0];
	if (personalnr === '' || personalnr === null || personalnr === undefined) {
		return;
	}
	const ab = gueltigAb instanceof Date ? gueltigAb : new Date(gueltigAb);
	const bis = HIST_END_DATE_LITE;

	appendHistIfPresent_(ss, 'Hist_Stammdaten', [
		personalnr,
		maRow[4] ?? '',
		maRow[5] ?? '',
		maRow[6] ?? '',
		maRow[7] ?? '',
		maRow[9] ?? '',
		ab,
		bis,
	]);

	appendHistIfPresent_(ss, 'Hist_Steuer_SV', [
		personalnr,
		maRow[19] ?? '',
		maRow[8] ?? '',
		maRow[10] ?? '',
		maRow[11] ?? '',
		maRow[13] ?? '',
		maRow[21] ?? '',
		maRow[30] ?? '',
		maRow[31] ?? '',
		maRow[32] ?? '',
		maRow[33] ?? '',
		maRow[34] ?? '',
		maRow[35] ?? '',
		ab,
		bis,
	]);

	appendHistIfPresent_(ss, 'Hist_Arbeitszeit_Vertrag', [
		personalnr,
		maRow[37] ?? 0,
		maRow[38] ?? '',
		maRow[12] ?? '',
		ab,
		bis,
	]);

	appendHistIfPresent_(ss, 'Hist_Beschaeftigung', [
		personalnr,
		maRow[14] ?? '',
		maRow[15] ?? '',
		maRow[16] ?? '',
		maRow[17] ?? '',
		ab,
		bis,
	]);

	appendHistIfPresent_(ss, 'Hist_Kontakt', [
		personalnr,
		maRow[26] ?? '',
		maRow[27] ?? '',
		maRow[28] ?? '',
		ab,
		bis,
	]);

	appendHistIfPresent_(ss, 'Hist_Gehalt', [
		personalnr,
		0,
		maRow[20] === '' ? 0 : maRow[20],
		ab,
		bis,
	]);
}

/**
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 * @param {string} sheetName
 * @param {unknown[]} row
 */
function appendHistIfPresent_(ss, sheetName, row) {
	const sheet = ss.getSheetByName(sheetName);
	if (!sheet) {
		return;
	}
	sheet.appendRow(row);
}
