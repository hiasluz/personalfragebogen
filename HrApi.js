/**
 * HR-Dashboard API — Allowlist Pflicht.
 */

/**
 * @param {string} email
 * @returns {boolean}
 */
function isHrUser_(email) {
	const allow = getHrAllowlist_();
	if (!allow.length) {
		return false;
	}
	return allow.indexOf(String(email || '').toLowerCase()) >= 0;
}

/**
 * @returns {string}
 */
function assertHr_() {
	const email = Session.getActiveUser().getEmail();
	if (!email || !isHrUser_(email)) {
		throw new Error('Kein HR-Zugriff');
	}
	return email;
}

/**
 * @param {string} inviteEmail
 * @param {string} profil
 * @param {string} [displayName]
 * @param {string} [note]
 * @returns {{ok: boolean, invitationId?: string, error?: string}}
 */
function createInvitation(inviteEmail, profil, displayName, note) {
	assertHr_();
	const email = String(inviteEmail || '').trim().toLowerCase();
	if (!email || email.indexOf('@') < 0) {
		return { ok: false, error: 'email' };
	}
	const validProfiles = Object.keys(EINLADUNGS_PROFIL).map((k) => EINLADUNGS_PROFIL[k]);
	if (validProfiles.indexOf(profil) < 0) {
		return { ok: false, error: 'profil' };
	}

	const invitationId = Utilities.getUuid();
	const rawToken = createRawToken_();
	const tokenHash = hashToken_(rawToken);
	const folderId = createInvitationFolder_(invitationId, email);
	const createdBy = Session.getActiveUser().getEmail();
	const expiresAt = expiresInDays_(TOKEN_TTL_DAYS);

	appendInvitation_({
		invitationId: invitationId,
		tokenHash: tokenHash,
		inviteEmail: email,
		einladungsProfil: profil,
		displayName: displayName || '',
		note: note || '',
		status: INVITE_STATUS.OFFEN,
		createdAt: new Date(),
		expiresAt: expiresAt,
		driveFolderId: folderId,
		createdBy: createdBy,
	});

	const link = buildMagicLink_(rawToken);
	const profilLabel = profilLabel_(profil);
	const html =
		'<div style="font-family:Manrope,sans-serif;background:#fbf9f4;padding:24px;color:#1b1c19">' +
		'<h1 style="font-family:Arvo,Georgia,serif;color:#00450d">Luzernenhof</h1>' +
		'<p>Hallo' + (displayName ? ' ' + escapeHtml_(displayName) : '') + ',</p>' +
		'<p>bitte fülle den Personalfragebogen aus (' + escapeHtml_(profilLabel) + ').</p>' +
		'<p><a href="' + link + '" style="display:inline-block;background:#FF6847;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-family:Arvo,Georgia,serif">Formular öffnen</a></p>' +
		'<p style="color:#41493e;font-size:14px">Der Link ist ' + TOKEN_TTL_DAYS + ' Tage gültig und kann bis zum Absenden erneut geöffnet werden.</p>' +
		'<p style="color:#717a6d;font-size:12px">Falls der Button nicht funktioniert:<br>' + escapeHtml_(link) + '</p>' +
		'</div>';

	try {
		GmailApp.sendEmail(email, 'Personalfragebogen Luzernenhof — bitte ausfüllen', 'Bitte öffne den Link in der HTML-Mail.', {
			htmlBody: html,
			name: 'Luzernenhof Personal',
			replyTo: getFormReplyToEmail_(),
		});
	} catch (err) {
		console.error('Einladungsmail fehlgeschlagen');
		return toScriptRunSafe_({
			ok: false,
			error: 'mail',
			message: String(err && err.message ? err.message : err),
			invitationId: invitationId,
			magicLink: link,
		});
	}

	return toScriptRunSafe_({ ok: true, invitationId: invitationId, magicLink: link });
}

/**
 * @returns {{ok: boolean, items: Object[], hrEmail: string}}
 */
function listInvitations() {
	const hrEmail = assertHr_();
	const items = listAllInvitations_().map((inv) => ({
		invitationId: inv.invitationId,
		inviteEmail: inv.inviteEmail,
		einladungsProfil: inv.einladungsProfil,
		displayName: inv.displayName,
		note: inv.note,
		status: inv.status,
		createdAt: inv.createdAt ? new Date(inv.createdAt).toISOString() : null,
		expiresAt: inv.expiresAt ? new Date(inv.expiresAt).toISOString() : null,
		submittedAt: inv.submittedAt ? new Date(inv.submittedAt).toISOString() : null,
		missingNachweis: !!inv.missingNachweis,
		personalNr: inv.personalNr || '',
		driveFolderId: inv.driveFolderId,
	}));
	return toScriptRunSafe_({ ok: true, items: items, hrEmail: hrEmail });
}

/**
 * Sheet-Invite → JSON-sicheres DTO (keine Date-Objekte, kein _row, kein schema).
 * @param {Object} invite
 * @returns {Object}
 */
function inviteToHrDto_(invite) {
	const toIso = (v) => {
		if (!v) return null;
		try {
			const d = v instanceof Date ? v : new Date(v);
			return isNaN(d.getTime()) ? String(v) : d.toISOString();
		} catch (err) {
			return String(v);
		}
	};
	return {
		invitationId: String(invite.invitationId || ''),
		inviteEmail: String(invite.inviteEmail || ''),
		einladungsProfil: String(invite.einladungsProfil || ''),
		displayName: String(invite.displayName || ''),
		note: String(invite.note || ''),
		status: String(invite.status || ''),
		createdAt: toIso(invite.createdAt),
		expiresAt: toIso(invite.expiresAt),
		submittedAt: toIso(invite.submittedAt),
		driveFolderId: String(invite.driveFolderId || ''),
		missingNachweis: !!invite.missingNachweis,
		personalNr: invite.personalNr != null && invite.personalNr !== '' ? String(invite.personalNr) : '',
		createdBy: String(invite.createdBy || ''),
		revokedAt: toIso(invite.revokedAt),
		renewedAt: toIso(invite.renewedAt),
	};
}

/**
 * Meta aus Antworten-Sheet → nur JSON-sichere Primitiven (kein Date).
 * @param {Object} meta
 * @returns {Object}
 */
function antwortMetaToHrDto_(meta) {
	const m = meta || {};
	const toIso = (v) => {
		if (!v) return null;
		try {
			const d = v instanceof Date ? v : new Date(v);
			return isNaN(d.getTime()) ? String(v) : d.toISOString();
		} catch (err) {
			return String(v);
		}
	};
	const uploadIds = Array.isArray(m.uploadIds) ? m.uploadIds.map((x) => String(x)) : [];
	return {
		updatedAt: toIso(m.updatedAt),
		signatureFileId: String(m.signatureFileId || ''),
		signatureGuardianFileId: String(m.signatureGuardianFileId || ''),
		summaryFileId: String(m.summaryFileId || ''),
		uploadIds: uploadIds,
	};
}

/**
 * google.script.run verträgt nur JSON-ähnliche Werte; Roundtrip verhindert null-Responses.
 * @param {Object} obj
 * @returns {Object}
 */
function toScriptRunSafe_(obj) {
	return JSON.parse(JSON.stringify(obj));
}

/**
 * @param {string} invitationId
 * @returns {Object}
 */
function getInvitationDetail(invitationId) {
	try {
		assertHr_();
		const id = String(invitationId || '').trim();
		console.log('getInvitationDetail id=', id);
		if (!id) {
			return { ok: false, error: 'missing_id', message: 'invitationId leer' };
		}
		const found = findInvitationById_(id);
		if (!found) {
			console.warn('getInvitationDetail not_found', id);
			return {
				ok: false,
				error: 'not_found',
				message: 'Keine Einladung mit invitationId=' + id,
			};
		}
		const antwort = getAntwort_(id) || { payload: null, meta: {} };
		const out = {
			ok: true,
			invite: inviteToHrDto_(found.invite),
			payload: antwort.payload || null,
			meta: antwortMetaToHrDto_(antwort.meta),
			magicLinkHint:
				'Der Original-Link steht nur in der Einladungsmail (Token nie im Sheet). ' +
				'Hier „Link erneuern“ nutzen — neuer Token, alter Link ungültig.',
		};
		return toScriptRunSafe_(out);
	} catch (err) {
		console.error('getInvitationDetail exception', err);
		return {
			ok: false,
			error: 'exception',
			message: String(err && err.message ? err.message : err),
		};
	}
}

/**
 * clasp-run / Diagnose: Lookup ohne HR-DTO-Ballast.
 * @param {string} invitationId
 * @returns {Object}
 */
function debugInvitationLookup(invitationId) {
	const id = String(invitationId || '').trim();
	const found = findInvitationById_(id);
	if (!found) {
		return { ok: false, error: 'not_found', invitationId: id };
	}
	return {
		ok: true,
		invitationId: found.invite.invitationId,
		inviteEmail: found.invite.inviteEmail,
		status: found.invite.status,
		row: found.row,
	};
}

/**
 * @param {string} invitationId
 * @param {boolean} [sendEmail]
 * @returns {{ok: boolean, magicLink?: string, error?: string}}
 */
function renewInvitation(invitationId, sendEmail) {
	try {
		assertHr_();
		const id = String(invitationId || '').trim();
		console.log('renewInvitation id=', id, 'sendEmail=', sendEmail);
		const found = findInvitationById_(id);
		if (!found) {
			return { ok: false, error: 'not_found', message: 'Keine Einladung mit invitationId=' + id };
		}
		const invite = found.invite;
		if (invite.status === INVITE_STATUS.EINGEGANGEN || invite.status === INVITE_STATUS.UEBERNOMMEN) {
			return { ok: false, error: 'status', message: 'Status ' + invite.status + ' erlaubt keinen neuen Link' };
		}

		const rawToken = createRawToken_();
		const tokenHash = hashToken_(rawToken);
		const expiresAt = expiresInDays_(TOKEN_TTL_DAYS);
		updateInvitationFields_(found.row, {
			tokenHash: tokenHash,
			expiresAt: expiresAt,
			status: INVITE_STATUS.OFFEN,
			revokedAt: '',
			renewedAt: new Date(),
		});

		const link = buildMagicLink_(rawToken);
		const shouldMail = sendEmail !== false;
		if (shouldMail) {
			const html =
				'<div style="font-family:Manrope,sans-serif;padding:24px">' +
				'<p>Dein Link zum Personalfragebogen wurde erneuert.</p>' +
				'<p><a href="' + link + '">Formular öffnen</a></p>' +
				'<p>Gültig ' + TOKEN_TTL_DAYS + ' Tage.</p></div>';
			try {
				GmailApp.sendEmail(invite.inviteEmail, 'Personalfragebogen — Link erneuert', link, {
					htmlBody: html,
					name: 'Luzernenhof Personal',
					replyTo: getFormReplyToEmail_(),
				});
			} catch (err) {
				return toScriptRunSafe_({
					ok: false,
					error: 'mail',
					message: String(err && err.message ? err.message : err),
					magicLink: link,
				});
			}
		}
		return toScriptRunSafe_({ ok: true, magicLink: link, emailed: shouldMail });
	} catch (err) {
		console.error('renewInvitation exception', err);
		return {
			ok: false,
			error: 'exception',
			message: String(err && err.message ? err.message : err),
		};
	}
}

/**
 * @param {string} invitationId
 * @returns {{ok: boolean, error?: string}}
 */
function revokeInvitation(invitationId) {
	assertHr_();
	const found = findInvitationById_(invitationId);
	if (!found) {
		return { ok: false, error: 'not_found' };
	}
	if (found.invite.status === INVITE_STATUS.UEBERNOMMEN) {
		return { ok: false, error: 'status' };
	}
	updateInvitationFields_(found.row, {
		status: INVITE_STATUS.WIDERRUFEN,
		revokedAt: new Date(),
	});
	return { ok: true };
}

/**
 * @param {string} invitationId
 * @param {Object} [hrOverrides] AG-Felder z. B. rvEingang, rvWirkung, lohnst, kst, …
 * @returns {{ok: boolean, personalNr?: number|string, error?: string}}
 */
function uebernehmenInvitation(invitationId, hrOverrides) {
	assertHr_();
	return uebernehmenZuMitarbeiter_(invitationId, hrOverrides || {});
}

/**
 * @param {string} profil
 * @returns {string}
 */
function profilLabel_(profil) {
	const map = {
		sv_pflichtig: 'SV-pflichtig',
		geringfuegig: 'Minijob / geringfügig',
		kurzfristig: 'kurzfristig',
		schuelerpraktikum: 'Schülerpraktikum',
	};
	return map[profil] || profil;
}

/**
 * Setup nur mit angemeldetem Google-Konto (Editor / clasp run).
 * Anonyme Web-App-Aufrufe (leere ActiveUser-Mail) werden abgewiesen.
 * Leere Allowlist = Ersteinrichtung; danach nur Allowlist-Mitglieder.
 * @returns {string} caller email
 */
function assertSetupCaller_() {
	const email = String(Session.getActiveUser().getEmail() || '')
		.trim()
		.toLowerCase();
	if (!email) {
		throw new Error('Kein Zugriff');
	}
	const allow = getHrAllowlist_();
	if (allow.length && allow.indexOf(email) < 0) {
		throw new Error('Kein HR-Zugriff');
	}
	return email;
}

/**
 * Manuell: HR_ALLOWLIST und PUBLIC_WEBAPP_URL setzen (Editor / clasp run).
 * @param {string} emailsCsv
 * @param {string} [publicUrl]
 * @returns {{ok: boolean}}
 */
function setHrAllowlist(emailsCsv, publicUrl) {
	assertSetupCaller_();
	const props = getProps_();
	props.setProperty('HR_ALLOWLIST', String(emailsCsv || ''));
	if (publicUrl) {
		props.setProperty('PUBLIC_WEBAPP_URL', String(publicUrl));
	}
	return { ok: true };
}

/** Alias für clasp run — gleiche Auth wie setHrAllowlist */
function setHrAllowlistPublic(emailsCsv, publicUrl) {
	return setHrAllowlist(emailsCsv, publicUrl);
}
