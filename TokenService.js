/**
 * Token: Klartext nur in Mail; Sheet speichert SHA-256(token+pepper).
 * Entropy: Utilities.getUuid() (GAS-nativ). getRandomBytes existiert nicht in Apps Script.
 */

/**
 * ~256+ bit Secret aus mehreren UUID v4 (~122 bit je UUID).
 * @param {number} [uuidCount=3]
 * @returns {string} web-safe Base64 ohne Padding
 */
function randomSecretFromUuids_(uuidCount) {
	const count = uuidCount >= 2 ? uuidCount : 3;
	const parts = [];
	for (let i = 0; i < count; i++) {
		parts.push(Utilities.getUuid().replace(/-/g, ''));
	}
	return Utilities.base64EncodeWebSafe(parts.join('')).replace(/=+$/, '');
}

/**
 * @returns {string}
 */
function ensureTokenPepper_() {
	const props = getProps_();
	let pepper = props.getProperty('TOKEN_PEPPER');
	if (!pepper) {
		pepper = randomSecretFromUuids_(3);
		props.setProperty('TOKEN_PEPPER', pepper);
	}
	return pepper;
}

/**
 * @returns {string} Klartext-Token (nur für Mail / Link), ~256+ bit
 */
function createRawToken_() {
	const left = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
	const right = randomSecretFromUuids_(2);
	return left + '.' + right;
}

/**
 * @param {string} token
 * @returns {string} hex SHA-256
 */
function hashToken_(token) {
	const pepper = ensureTokenPepper_();
	const digest = Utilities.computeDigest(
		Utilities.DigestAlgorithm.SHA_256,
		token + pepper,
		Utilities.Charset.UTF_8,
	);
	return digest
		.map((byte) => {
			const v = byte < 0 ? byte + 256 : byte;
			return ('0' + v.toString(16)).slice(-2);
		})
		.join('');
}

/**
 * Soft Rate-Limit pro Token-Hash.
 * @param {string} tokenHash
 * @returns {boolean} true wenn erlaubt
 */
function checkRateLimit_(tokenHash) {
	const cache = CacheService.getScriptCache();
	const key = 'rl_' + tokenHash.slice(0, 40);
	const raw = cache.get(key);
	const count = raw ? Number(raw) : 0;
	if (count >= RATE_LIMIT_MAX) {
		return false;
	}
	cache.put(key, String(count + 1), RATE_LIMIT_WINDOW_SEC);
	return true;
}

/**
 * @param {string} token
 * @returns {{ok: boolean, reason?: string, invite?: Object, row?: number}}
 */
function resolveTokenAccess_(token) {
	if (!token || typeof token !== 'string' || token.length < 20) {
		return { ok: false, reason: 'invalid' };
	}

	const tokenHash = hashToken_(token);
	if (!checkRateLimit_(tokenHash)) {
		return { ok: false, reason: 'rate' };
	}

	const found = findInvitationByTokenHash_(tokenHash);
	if (!found) {
		return { ok: false, reason: 'invalid' };
	}

	const invite = found.invite;
	const status = invite.status;
	const now = new Date();
	const expiresAt = invite.expiresAt instanceof Date ? invite.expiresAt : new Date(invite.expiresAt);

	if (status === INVITE_STATUS.WIDERRUFEN || status === INVITE_STATUS.UEBERNOMMEN || status === INVITE_STATUS.EINGEGANGEN) {
		return { ok: false, reason: 'closed' };
	}

	if (status === INVITE_STATUS.ABGELAUFEN || now > expiresAt) {
		if (status !== INVITE_STATUS.ABGELAUFEN) {
			updateInvitationFields_(found.row, { status: INVITE_STATUS.ABGELAUFEN });
		}
		return { ok: false, reason: 'closed' };
	}

	if (status !== INVITE_STATUS.OFFEN && status !== INVITE_STATUS.ENTWURF) {
		return { ok: false, reason: 'closed' };
	}

	return { ok: true, invite: invite, row: found.row };
}

/**
 * @param {number} days
 * @returns {Date}
 */
function expiresInDays_(days) {
	const d = new Date();
	d.setDate(d.getDate() + days);
	return d;
}
