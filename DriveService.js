/**
 * Drive: Einladungs-Ordner, Uploads, Summary, Move nach Übernahme.
 */

/**
 * @param {string} invitationId
 * @param {string} inviteEmail
 * @returns {string} folderId
 */
function createInvitationFolder_(invitationId, inviteEmail) {
	const root = DriveApp.getFolderById(getIntakeDriveRootId_());
	const safeEmail = String(inviteEmail || 'unknown').replace(/[^\w.@+-]/g, '_').slice(0, 60);
	const name = invitationId.slice(0, 8) + '_' + safeEmail;
	return root.createFolder(name).getId();
}

/**
 * Vertrag: heute Vorname-only; später pad(personalNr)_Vorname ohne API-Bruch.
 * @param {number|string} personalNr
 * @param {string} vorname
 * @returns {GoogleAppsScript.Drive.Folder}
 */
function resolveMitarbeiterDriveFolder_(personalNr, vorname) {
	const folderName = String(vorname || '').trim();
	if (!folderName) {
		throw new Error('Vorname fehlt für Drive-Ordner');
	}
	const parent = DriveApp.getFolderById(getLohnDriveParentId_());
	const folders = parent.getFolders();
	while (folders.hasNext()) {
		const folder = folders.next();
		if (folder.getName() === folderName) {
			return folder;
		}
	}
	return parent.createFolder(folderName);
}

/**
 * @param {string} folderId
 * @param {string} fileName
 * @param {string} mimeType
 * @param {string} base64Data
 * @returns {{fileId: string, url: string}}
 */
function saveBase64ToFolder_(folderId, fileName, mimeType, base64Data) {
	const folder = DriveApp.getFolderById(folderId);
	const blob = Utilities.newBlob(Utilities.base64Decode(base64Data), mimeType, fileName);
	const file = folder.createFile(blob);
	file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
	return { fileId: file.getId(), url: file.getUrl() };
}

/**
 * @param {string} dataUrl data:image/png;base64,...
 * @returns {{mimeType: string, base64: string}|null}
 */
function parseDataUrl_(dataUrl) {
	if (!dataUrl || typeof dataUrl !== 'string') {
		return null;
	}
	const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
	if (!match) {
		return null;
	}
	return { mimeType: match[1], base64: match[2] };
}

/**
 * @param {string} folderId
 * @param {string} htmlBody
 * @param {string} fileName
 * @returns {string} fileId
 */
function saveSummaryHtml_(folderId, htmlBody, fileName) {
	const folder = DriveApp.getFolderById(folderId);
	const blob = Utilities.newBlob(htmlBody, MimeType.HTML, fileName);
	const file = folder.createFile(blob);
	return file.getId();
}

/**
 * Verschiebt alle Dateien aus Staging-Ordner in Zielordner.
 * @param {string} sourceFolderId
 * @param {GoogleAppsScript.Drive.Folder} targetFolder
 * @returns {number} moved count
 */
function moveFolderContents_(sourceFolderId, targetFolder) {
	if (!sourceFolderId) {
		return 0;
	}
	const source = DriveApp.getFolderById(sourceFolderId);
	const files = source.getFiles();
	let count = 0;
	while (files.hasNext()) {
		const file = files.next();
		file.moveTo(targetFolder);
		count++;
	}
	return count;
}
