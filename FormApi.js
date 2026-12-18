/**
 * Public Form API (google.script.run) — nur Token-basiert.
 */

/**
 * @param {string} token
 * @returns {Object}
 */
function getFormState(token) {
	const access = resolveTokenAccess_(token);
	if (!access.ok) {
		return { ok: false, error: 'ungueltig' };
	}
	const invite = access.invite;
	const schema = getSchemaForProfil_(invite.einladungsProfil);
	const antwort = getAntwort_(invite.invitationId);
	return {
		ok: true,
		profil: invite.einladungsProfil,
		displayName: invite.displayName,
		status: invite.status,
		expiresAt: invite.expiresAt ? new Date(invite.expiresAt).toISOString() : null,
		schema: schema,
		payload: antwort.payload || {},
		uploadIds: (antwort.meta && antwort.meta.uploadIds) || [],
		rvMerkblatt: schema.needsRvMerkblatt ? getRvMerkblattText_() : '',
	};
}

/**
 * @param {string} token
 * @param {Object} payload
 * @returns {{ok: boolean, error?: string}}
 */
function saveDraft(token, payload) {
	const access = resolveTokenAccess_(token);
	if (!access.ok) {
		return { ok: false, error: 'ungueltig' };
	}
	const normalized = normalizePayloadDefaults_(payload || {}, access.invite.einladungsProfil);
	upsertAntwort_(access.invite.invitationId, normalized);
	if (access.invite.status === INVITE_STATUS.OFFEN) {
		updateInvitationFields_(access.row, { status: INVITE_STATUS.ENTWURF });
	}
	return { ok: true, payload: normalized };
}

/**
 * @param {string} token
 * @param {string} fileName
 * @param {string} mimeType
 * @param {string} base64Data
 * @param {string} nachweisKey
 * @returns {{ok: boolean, fileId?: string, error?: string}}
 */
function uploadNachweis(token, fileName, mimeType, base64Data, nachweisKey) {
	const access = resolveTokenAccess_(token);
	if (!access.ok) {
		return { ok: false, error: 'ungueltig' };
	}
	const invite = access.invite;
	if (!invite.driveFolderId) {
		return { ok: false, error: 'kein_ordner' };
	}
	const schema = getSchemaForProfil_(invite.einladungsProfil);
	const allowedKeys = (schema.nachweise || []).map((n) => n && n.key).filter(Boolean);
	if (!allowedKeys.includes(nachweisKey)) {
		return { ok: false, error: 'ungueltiger_nachweis' };
	}
	const safeName = String(nachweisKey || 'nachweis') + '_' + String(fileName || 'datei').replace(/[^\w.\-äöüÄÖÜß ]+/g, '_');
	const saved = saveBase64ToFolder_(invite.driveFolderId, safeName, mimeType || 'application/octet-stream', base64Data);
	const antwort = getAntwort_(invite.invitationId);
	const uploadIds = (antwort.meta && antwort.meta.uploadIds) ? antwort.meta.uploadIds.slice() : [];
	uploadIds.push({ key: nachweisKey, fileId: saved.fileId, name: safeName, at: new Date().toISOString() });
	upsertAntwort_(invite.invitationId, antwort.payload || {}, { uploadIds: uploadIds });
	return { ok: true, fileId: saved.fileId };
}

/**
 * @param {string} token
 * @param {Object} payload
 * @param {string} signatureDataUrl
 * @param {string} [guardianSignatureDataUrl]
 * @param {boolean} [missingNachweis]
 * @returns {{ok: boolean, error?: string, missing?: string[]}}
 */
function submitForm(token, payload, signatureDataUrl, guardianSignatureDataUrl, missingNachweis) {
	const access = resolveTokenAccess_(token);
	if (!access.ok) {
		return { ok: false, error: 'ungueltig' };
	}
	const invite = access.invite;
	const schema = getSchemaForProfil_(invite.einladungsProfil);
	const raw = payload || {};
	if (raw.rechtlicheErklaerung !== true && raw.rechtlicheErklaerung !== 'true') {
		return {
			ok: false,
			error: 'pflichtfelder',
			missing: ['Datenschutz & Rechtliche Erklärung'],
		};
	}
	const validation = validatePayloadRequired_(invite.einladungsProfil, raw);
	if (!validation.ok) {
		if (validation.invalid && validation.invalid.length) {
			return { ok: false, error: 'ungueltig_format', missing: validation.missing, invalid: validation.invalid };
		}
		return { ok: false, error: 'pflichtfelder', missing: validation.missing, invalid: validation.invalid };
	}
	const data = normalizePayloadDefaults_(raw, invite.einladungsProfil);
	const antwortExisting = getAntwort_(invite.invitationId);
	const uploadIds = (antwortExisting.meta && antwortExisting.meta.uploadIds) || [];
	const visibleNachweise = filterVisibleNachweise_(schema.nachweise, data, invite.einladungsProfil);
	const missingDocs = missingNachweisLabels_(visibleNachweise, uploadIds);
	const flagMissingDocs = missingNachweis === true || missingDocs.length > 0;
	if (!signatureDataUrl) {
		return { ok: false, error: 'signatur' };
	}
	const needsGuardian =
		schema.needsGuardianSignature && isMinderjaehrigFromGebDatum_(data.gebDatum);
	if (needsGuardian && !guardianSignatureDataUrl) {
		return { ok: false, error: 'signatur_vertreter' };
	}

	const extra = {};
	const sig = parseDataUrl_(signatureDataUrl);
	if (sig) {
		const saved = saveBase64ToFolder_(invite.driveFolderId, 'unterschrift.png', sig.mimeType, sig.base64);
		extra.signatureFileId = saved.fileId;
	}
	if (guardianSignatureDataUrl) {
		const gSig = parseDataUrl_(guardianSignatureDataUrl);
		if (gSig) {
			const savedG = saveBase64ToFolder_(invite.driveFolderId, 'unterschrift_vertreter.png', gSig.mimeType, gSig.base64);
			extra.signatureGuardianFileId = savedG.fileId;
		}
	}

	upsertAntwort_(invite.invitationId, data, extra);

	const summaryHtml = buildSummaryHtml_(invite, data, schema);
	const summaryId = saveSummaryHtml_(
		invite.driveFolderId,
		summaryHtml,
		'Zusammenfassung_Personalfragebogen.html',
	);
	upsertAntwort_(invite.invitationId, data, { summaryFileId: summaryId });

	const mailTo = String(data.email || getFormReplyToEmail_()).trim();
	try {
		GmailApp.sendEmail(
			mailTo,
			'Deine Angaben — Personalfragebogen Luzernenhof',
			'Vielen Dank. Deine Angaben sind eingegangen. Eine HTML-Zusammenfassung liegt bei.',
			{
				htmlBody: summaryHtml,
				name: 'Luzernenhof Personal',
				replyTo: getFormReplyToEmail_(),
			},
		);
	} catch (err) {
		console.error('Summary-Mail fehlgeschlagen');
	}

	updateInvitationFields_(access.row, {
		status: INVITE_STATUS.EINGEGANGEN,
		submittedAt: new Date(),
		missingNachweis: flagMissingDocs,
	});

	notifyHrEingegangen_(invite, data);

	return { ok: true, missingNachweise: missingDocs };
}

/**
 * @param {Object} invite
 * @param {Object} payload
 * @param {Object} schema
 * @returns {string}
 */
function buildSummaryHtml_(invite, payload, schema) {
	const data = withDerivedShowFlags_(payload || {}, invite.einladungsProfil);
	const rows = [];
	schema.sections.forEach((section) => {
		if (section.showIfKey && !matchesShowIf_(data, section)) {
			return;
		}
		rows.push('<h2 style="font-family:Arvo,Georgia,serif;color:#00450d">' + escapeHtml_(section.title) + '</h2>');
		section.fields.forEach((field) => {
			if (field.showIfKey && !matchesShowIf_(data, field)) {
				return;
			}
			const val = data[field.key];
			if (val === undefined || val === null || val === '' || val === false) {
				return;
			}
			if (field.type === 'checkboxes') {
				const selected = Array.isArray(val) ? val.filter((v) => String(v || '').trim() !== '') : [];
				if (!selected.length) {
					return;
				}
				const labelsByVal = {};
				(field.options || []).forEach((o) => {
					labelsByVal[String(o.value)] = o.label;
				});
				const shown = selected.map((v) => labelsByVal[String(v)] || String(v)).join(', ');
				rows.push(
					'<p style="font-family:Manrope,sans-serif;margin:0.25rem 0"><strong>' +
						escapeHtml_(field.label) +
						':</strong> ' +
						escapeHtml_(shown) +
						'</p>',
				);
				return;
			}
			if (field.type === 'repeatable' && Array.isArray(val)) {
				if (!val.length) {
					return;
				}
				rows.push(
					'<p style="font-family:Manrope,sans-serif;margin:0.5rem 0 0.25rem"><strong>' +
						escapeHtml_(field.label) +
						'</strong></p>',
				);
				val.forEach((row, idx) => {
					const parts = (field.itemFields || []).map((sub) => {
						const v = row && row[sub.key];
						if (v === undefined || v === null || v === '') {
							return '';
						}
						return escapeHtml_(sub.label) + ': ' + escapeHtml_(String(v));
					}).filter(Boolean);
					rows.push(
						'<p style="font-family:Manrope,sans-serif;margin:0.15rem 0 0.15rem 1rem">' +
							escapeHtml_((field.itemLabel || 'Eintrag') + ' ' + (idx + 1)) +
							' — ' +
							parts.join('; ') +
							'</p>',
					);
				});
				return;
			}
			rows.push(
				'<p style="font-family:Manrope,sans-serif;margin:0.25rem 0"><strong>' +
					escapeHtml_(field.label) +
					':</strong> ' +
					escapeHtml_(String(val)) +
					'</p>',
			);
		});
	});
	return [
		'<!DOCTYPE html><html><head><meta charset="utf-8"><title>Zusammenfassung</title></head>',
		'<body style="background:#fbf9f4;color:#1b1c19;padding:24px">',
		'<h1 style="font-family:Arvo,Georgia,serif;color:#00450d">Luzernenhof — Personalfragebogen</h1>',
		'<p style="font-family:Manrope,sans-serif">Profil: ' + escapeHtml_(invite.einladungsProfil) + '</p>',
		'<p style="font-family:Manrope,sans-serif">Eingegangen: ' + escapeHtml_(new Date().toLocaleString('de-DE')) + '</p>',
		rows.join('\n'),
		'<p style="font-family:Manrope,sans-serif;margin-top:2rem;color:#41493e">Diese Nachricht bestätigt den Eingang. Die Unterschrift wurde elektronisch erfasst.</p>',
		'</body></html>',
	].join('\n');
}

/**
 * @param {string} text
 * @returns {string}
 */
function escapeHtml_(text) {
	return String(text)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

/**
 * @param {Object} invite
 * @param {Object} payload
 */
function notifyHrEingegangen_(invite, payload) {
	const allow = getHrAllowlist_();
	if (!allow.length) {
		return;
	}
	const name = [payload.vorname, payload.name].filter(Boolean).join(' ') || invite.displayName || invite.inviteEmail;
	const subject = 'Personalfragebogen eingegangen: ' + name;
	const body =
		'Neue Antwort eingegangen.\n\n' +
		'Name: ' + name + '\n' +
		'Profil: ' + invite.einladungsProfil + '\n' +
		'Einladung: ' + invite.invitationId + '\n' +
		'Bitte im HR-Dashboard prüfen und ggf. übernehmen.';
	allow.forEach((email) => {
		try {
			GmailApp.sendEmail(email, subject, body, { name: 'Personalfragebogen Intake' });
		} catch (err) {
			console.error('HR-Notify fehlgeschlagen');
		}
	});
}
