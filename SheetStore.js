/**
 * Intake-Sheet Zugriff (Einladungen + Antworten).
 */

/**
 * @returns {GoogleAppsScript.Spreadsheet.Spreadsheet}
 */
function getIntakeSpreadsheet_() {
	return SpreadsheetApp.openById(getIntakeSpreadsheetId_());
}

/**
 * @param {string} name
 * @returns {GoogleAppsScript.Spreadsheet.Sheet}
 */
function getOrCreateSheet_(name, headers) {
	const ss = getIntakeSpreadsheet_();
	let sheet = ss.getSheetByName(name);
	if (!sheet) {
		sheet = ss.insertSheet(name);
	}
	if (sheet.getLastRow() === 0) {
		sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
		sheet.setFrozenRows(1);
	}
	return sheet;
}

/**
 * @returns {GoogleAppsScript.Spreadsheet.Sheet}
 */
function getEinladungenSheet_() {
	return getOrCreateSheet_(SHEET_EINLADUNGEN, EINLADUNGEN_HEADERS);
}

/**
 * @returns {GoogleAppsScript.Spreadsheet.Sheet}
 */
function getAntwortenSheet_() {
	return getOrCreateSheet_(SHEET_ANTWORTEN, ANTWORTEN_HEADERS);
}

/**
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @param {number} row
 * @returns {Object}
 */
function rowToInvitation_(sheet, row) {
	const values = sheet.getRange(row, 1, 1, EINLADUNGEN_HEADERS.length).getValues()[0];
	return {
		invitationId: String(values[COL_E.ID - 1] || ''),
		tokenHash: String(values[COL_E.TOKEN_HASH - 1] || ''),
		inviteEmail: String(values[COL_E.INVITE_EMAIL - 1] || ''),
		einladungsProfil: String(values[COL_E.PROFIL - 1] || ''),
		displayName: String(values[COL_E.DISPLAY_NAME - 1] || ''),
		note: String(values[COL_E.NOTE - 1] || ''),
		status: String(values[COL_E.STATUS - 1] || ''),
		createdAt: values[COL_E.CREATED_AT - 1],
		expiresAt: values[COL_E.EXPIRES_AT - 1],
		submittedAt: values[COL_E.SUBMITTED_AT - 1],
		driveFolderId: String(values[COL_E.DRIVE_FOLDER_ID - 1] || ''),
		missingNachweis: values[COL_E.MISSING_NACHWEIS - 1] === true || values[COL_E.MISSING_NACHWEIS - 1] === 'TRUE',
		personalNr: values[COL_E.PERSONAL_NR - 1] || '',
		createdBy: String(values[COL_E.CREATED_BY - 1] || ''),
		revokedAt: values[COL_E.REVOKED_AT - 1],
		renewedAt: values[COL_E.RENEWED_AT - 1],
		hrNotified: values[COL_E.HR_NOTIFIED - 1],
		_row: row,
	};
}

/**
 * @param {string} tokenHash
 * @returns {{invite: Object, row: number}|null}
 */
function findInvitationByTokenHash_(tokenHash) {
	const sheet = getEinladungenSheet_();
	const last = sheet.getLastRow();
	if (last < 2) {
		return null;
	}
	const hashes = sheet.getRange(2, COL_E.TOKEN_HASH, last, COL_E.TOKEN_HASH).getValues();
	for (let i = 0; i < hashes.length; i++) {
		if (String(hashes[i][0]) === tokenHash) {
			const row = i + 2;
			return { invite: rowToInvitation_(sheet, row), row: row };
		}
	}
	return null;
}

/**
 * @param {string} invitationId
 * @returns {{invite: Object, row: number}|null}
 */
function findInvitationById_(invitationId) {
	const want = String(invitationId || '').trim();
	if (!want) {
		return null;
	}
	const sheet = getEinladungenSheet_();
	const last = sheet.getLastRow();
	if (last < 2) {
		return null;
	}
	const ids = sheet.getRange(2, COL_E.ID, last, COL_E.ID).getValues();
	for (let i = 0; i < ids.length; i++) {
		if (String(ids[i][0] || '').trim() === want) {
			const row = i + 2;
			return { invite: rowToInvitation_(sheet, row), row: row };
		}
	}
	return null;
}

/**
 * @param {Object} fields
 * @returns {number} row
 */
function appendInvitation_(fields) {
	const sheet = getEinladungenSheet_();
	const row = [
		fields.invitationId,
		fields.tokenHash,
		fields.inviteEmail,
		fields.einladungsProfil,
		fields.displayName || '',
		fields.note || '',
		fields.status || INVITE_STATUS.OFFEN,
		fields.createdAt || new Date(),
		fields.expiresAt,
		fields.submittedAt || '',
		fields.driveFolderId || '',
		fields.missingNachweis === true,
		fields.personalNr || '',
		fields.createdBy || '',
		fields.revokedAt || '',
		fields.renewedAt || '',
		fields.hrNotified || '',
	];
	sheet.appendRow(row);
	return sheet.getLastRow();
}

/**
 * @param {number} row
 * @param {Object} patch
 */
function updateInvitationFields_(row, patch) {
	const sheet = getEinladungenSheet_();
	const map = {
		tokenHash: COL_E.TOKEN_HASH,
		inviteEmail: COL_E.INVITE_EMAIL,
		einladungsProfil: COL_E.PROFIL,
		displayName: COL_E.DISPLAY_NAME,
		note: COL_E.NOTE,
		status: COL_E.STATUS,
		expiresAt: COL_E.EXPIRES_AT,
		submittedAt: COL_E.SUBMITTED_AT,
		driveFolderId: COL_E.DRIVE_FOLDER_ID,
		missingNachweis: COL_E.MISSING_NACHWEIS,
		personalNr: COL_E.PERSONAL_NR,
		revokedAt: COL_E.REVOKED_AT,
		renewedAt: COL_E.RENEWED_AT,
		hrNotified: COL_E.HR_NOTIFIED,
	};
	Object.keys(patch).forEach((key) => {
		const col = map[key];
		if (col) {
			sheet.getRange(row, col).setValue(patch[key]);
		}
	});
}

/**
 * @returns {Object[]}
 */
function listAllInvitations_() {
	const sheet = getEinladungenSheet_();
	const last = sheet.getLastRow();
	if (last < 2) {
		return [];
	}
	const out = [];
	for (let row = 2; row <= last; row++) {
		out.push(rowToInvitation_(sheet, row));
	}
	out.sort((a, b) => {
		const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
		const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
		return tb - ta;
	});
	return out;
}

/**
 * @param {string} invitationId
 * @returns {{payload: Object|null, meta: Object}|null}
 */
function getAntwort_(invitationId) {
	const sheet = getAntwortenSheet_();
	const last = sheet.getLastRow();
	if (last < 2) {
		return { payload: null, meta: {}, row: 0 };
	}
	const ids = sheet.getRange(2, COL_A.ID, last, COL_A.ID).getValues();
	for (let i = 0; i < ids.length; i++) {
		if (String(ids[i][0]) === invitationId) {
			const row = i + 2;
			const values = sheet.getRange(row, 1, 1, ANTWORTEN_HEADERS.length).getValues()[0];
			let payload = null;
			try {
				payload = values[COL_A.PAYLOAD_JSON - 1] ? JSON.parse(String(values[COL_A.PAYLOAD_JSON - 1])) : null;
			} catch (err) {
				console.error('Antwort JSON parse', invitationId);
				payload = null;
			}
			let uploadIds = [];
			try {
				uploadIds = values[COL_A.UPLOAD_IDS_JSON - 1]
					? JSON.parse(String(values[COL_A.UPLOAD_IDS_JSON - 1]))
					: [];
			} catch (err2) {
				uploadIds = [];
			}
			return {
				payload: payload,
				meta: {
					updatedAt: values[COL_A.UPDATED_AT - 1],
					signatureFileId: String(values[COL_A.SIGNATURE_FILE_ID - 1] || ''),
					signatureGuardianFileId: String(values[COL_A.SIGNATURE_GUARDIAN_FILE_ID - 1] || ''),
					summaryFileId: String(values[COL_A.SUMMARY_FILE_ID - 1] || ''),
					uploadIds: uploadIds,
				},
				row: row,
			};
		}
	}
	return { payload: null, meta: {}, row: 0 };
}

/**
 * @param {string} invitationId
 * @param {Object} payload
 * @param {Object} [extra]
 */
function upsertAntwort_(invitationId, payload, extra) {
	const sheet = getAntwortenSheet_();
	const existing = getAntwort_(invitationId);
	const payloadJson = JSON.stringify(payload || {});
	const now = new Date();
	const uploadJson = JSON.stringify((extra && extra.uploadIds) || (existing.meta && existing.meta.uploadIds) || []);

	if (existing.row > 0) {
		sheet.getRange(existing.row, COL_A.PAYLOAD_JSON).setValue(payloadJson);
		sheet.getRange(existing.row, COL_A.UPDATED_AT).setValue(now);
		if (extra && extra.signatureFileId) {
			sheet.getRange(existing.row, COL_A.SIGNATURE_FILE_ID).setValue(extra.signatureFileId);
		}
		if (extra && extra.signatureGuardianFileId) {
			sheet.getRange(existing.row, COL_A.SIGNATURE_GUARDIAN_FILE_ID).setValue(extra.signatureGuardianFileId);
		}
		if (extra && extra.summaryFileId) {
			sheet.getRange(existing.row, COL_A.SUMMARY_FILE_ID).setValue(extra.summaryFileId);
		}
		if (extra && extra.uploadIds) {
			sheet.getRange(existing.row, COL_A.UPLOAD_IDS_JSON).setValue(uploadJson);
		}
		return existing.row;
	}

	sheet.appendRow([
		invitationId,
		payloadJson,
		now,
		(extra && extra.signatureFileId) || '',
		(extra && extra.signatureGuardianFileId) || '',
		(extra && extra.summaryFileId) || '',
		uploadJson,
	]);
	return sheet.getLastRow();
}
