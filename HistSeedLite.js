/**
 * Hist_-Seed für die Neuanlage (ohne löhne-Library).
 * Geschrieben wird nach Kopfzeilen-Namen, damit neue oder verschobene Spalten nichts verrutschen.
 * Hist_Gehalt bleibt leer: Der erste Satz entsteht in Team-Pflege, sobald der Lohn verhandelt ist.
 */

const HIST_END_DATE_LITE = new Date(9999, 11, 31);

/** Beitragsgruppen [KV, RV, AV, PV] je Personengruppenschlüssel. */
const HIST_BEITRAGSGRUPPEN_LITE = Object.freeze({
	101: [1, 1, 1, 1],
	106: [0, 1, 0, 0],
	109: [6, 1, 0, 0],
	110: [0, 0, 0, 0],
	123: [1, 1, 1, 1],
});

const HIST_LAENDER_LITE = Object.freeze({ DE: 'Deutschland', AT: 'Österreich', CH: 'Schweiz' });

/**
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 * @param {number} personalnr
 * @param {Object} form Fragebogen-Antworten
 * @param {Object} invite
 * @param {Object} hr AG-Felder, haben Vorrang
 */
function histSeedNeuanlage_(ss, personalnr, form, invite, hr) {
	const data = form || {};
	const h = hr || {};
	const eintritt = histDateLite_(h.ersteintritt || data.ersteintritt);
	const ab = eintritt || histDateLite_(new Date());
	const pgs = String(h.personengruppenschluessel || defaultPgs_(invite.einladungsProfil));
	const sv = histBeitragsgruppenLite_(pgs, data, h);
	const text = (value) => String(value || '').trim();
	const phone = (value) => (text(value) ? "'" + text(value) : '');

	const rows = {
		Hist_Personalia: {
			'Anrede': text(data.anrede),
			'Vorname': text(data.vorname),
			'Name': text(data.name),
			'Geburtsname': text(data.namenGeb),
			'Familienstand': text(data.familienstand),
		},
		Hist_Stammdaten: {
			'Straße': text(data.strasse),
			'Hausnr': text(data.hausnr),
			'PLZ': text(data.plz),
			'Ort': text(data.ort),
			'Bank': text(data.bank),
		},
		Hist_Steuer_SV: {
			'Steuerkl': h.sk || data.steuerkl || '',
			'Krankenkasse': text(data.krankenkasse),
			'Kirchenzug': normalizeKirchenzug_(data.kirchenzug || ''),
			'Lohnst': h.lohnst || data.lohnst || (data.versteuerungArt === 'pauschal' ? 'Pausch' : 'ja'),
			'K.-St.': h.kst || data.kst || '',
			'Mehrfachbesch.': data.mehrfachbeschaeftigung || 'nein',
			'KFB': h.kfb || data.kfb || 0,
			'KV': sv.kv,
			'RV': sv.rv,
			'AV': sv.av,
			'PV': sv.pv,
			'PV-Z': h.pvz || data.pvz || 0,
			'KV_Art': text(data.kvArt),
			'PGS': pgs,
		},
		Hist_Arbeitszeit_Vertrag: {
			'Stunden/Woche': h.stundenWoche || '',
			'Bezugszeitraum': 'Woche',
		},
		Hist_Beschaeftigung: {
			'Beginn': ab,
			'Ende': histDateLite_(h.ende1 || data.ende1) || '',
		},
		Hist_Kontakt: {
			'Tel1': phone(data.telefonnr),
			'Tel2': phone(data.tel2),
			'E-Mail': text(data.email),
		},
		Hist_Grunddaten: histGrunddatenLite_(data, invite, ab),
	};

	const fuehrerscheine = (Array.isArray(data.fuehrerscheinklassen) ? data.fuehrerscheinklassen : [])
		.map(text).filter(Boolean).join(', ');
	if (fuehrerscheine) {
		rows.Hist_Einsatz = { 'Führerscheine': fuehrerscheine };
	}
	const notfall = [data.notfallkontaktName, data.notfallkontaktTel].map(text).filter(Boolean).join(' · ');
	if (notfall) {
		rows.Hist_Notfall = { 'Notfallkontakte': notfall };
	}

	const missing = Object.keys(rows).filter((name) => !ss.getSheetByName(name));
	if (missing.length) {
		throw new Error('Blätter fehlen: ' + missing.join(', '));
	}
	Object.keys(rows).forEach((name) => {
		appendHistByHeader_(ss.getSheetByName(name), Object.assign(
			{ 'Personalnr': personalnr, 'Gültig_Ab': ab, 'Gültig_Bis': HIST_END_DATE_LITE },
			rows[name]
		));
	});
}

/**
 * @param {string} pgs
 * @param {Object} form
 * @param {Object} hr
 * @returns {{kv: unknown, rv: unknown, av: unknown, pv: unknown}}
 */
function histBeitragsgruppenLite_(pgs, form, hr) {
	const [kv, rv, av, pv] = HIST_BEITRAGSGRUPPEN_LITE[pgs] || ['', '', '', ''];
	const privat = form.kvArt === 'privat';
	const befreit = pgs === '109' && form.rvBefreiung === 'ja';
	const pick = (override, fallback) => (/^\d+$/.test(String(override || '')) ? Number(override) : fallback);
	return {
		kv: pick(hr.kv, privat ? 0 : kv),
		rv: pick(hr.rv, befreit ? 5 : rv),
		av: pick(hr.av, av),
		pv: pick(hr.pv, privat ? 0 : pv),
	};
}

/**
 * @param {Object} data
 * @param {Object} invite
 * @param {Date} eintritt
 * @returns {Object} Spalten von Hist_Grunddaten
 */
function histGrunddatenLite_(data, invite, eintritt) {
	const text = (value) => String(value || '').trim();
	const staats = text(data.staatsangehoerigkeit);
	return {
		'Ersteintritt': eintritt,
		'Vers-Nr': text(data.versnr),
		'Geb-Datum': histDateLite_(data.gebDatum) || '',
		'Steuer-Identnr': text(data.steuerIdentnr),
		'Geburtsort': text(data.geburtsort),
		'Staatsangehörigkeit': staats === 'Andere'
			? text(data.staatsangehoerigkeitAndere || data.staatsangehoerigkeitLabel || 'Andere')
			: (HIST_LAENDER_LITE[staats] || staats),
		'Schwerbehinderung': text(data.schwerbehinderung),
		'Schwerbehinderung_Grad': text(data.schwerbehinderungGrad),
		'Gleichstellung': text(data.gleichstellung),
		'Schulabschluss': text(data.schulabschluss),
		'Berufsausbildung': text(data.berufsausbildung),
		'Überlassen': 'nein',
		'Status_bei_Beginn': text(data.statusBeiBeginn),
		'Bankname': text(data.bankname),
		'BIC': text(data.bic),
		'Versteuerung_Art': text(data.versteuerungArt),
		'Abrechnung_als': text(data.abrechnungAls),
		'Kinder': text(data.kinder),
		'RV_Befreiung': text(data.rvBefreiung),
		'Betriebliche_Fahrzeuge': text(data.betrieblicheFahrzeuge),
		'Fragebogen_Extra': histSeedLiteFragebogenExtra_(data, invite),
		'Tätigkeitsschlüssel': text(data.taetigkeitsschluessel) || '11101',
	};
}

/**
 * Datum ohne Uhrzeit; 'yyyy-mm-dd' wird lokal gelesen.
 * @param {unknown} value
 * @returns {Date|null}
 */
function histDateLite_(value) {
	if (!value) {
		return null;
	}
	const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
	if (iso) {
		return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
	}
	const d = new Date(value);
	return isNaN(d.getTime()) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @param {Object} values Kopfzeilen-Name → Wert
 */
function appendHistByHeader_(sheet, values) {
	const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
	sheet.appendRow(headers.map((header) => values[String(header).trim()] ?? ''));
}

/**
 * Fragebogen-Extra JSON analog früherer Mitarbeiter-Spalte BY.
 * @param {Object} form
 * @param {Object} [invite]
 * @returns {string}
 */
function histSeedLiteFragebogenExtra_(form, invite) {
	const data = form || {};
	const EXTRA_KEYS = [
		'staatsangehoerigkeitAndere', 'hochschule', 'studiengang', 'fachsemester',
		'urlaubssemester', 'artDesStudiums', 'dualStudiumsArt', 'dualVerguetungPraxis',
		'pflichtpraktikum', 'jobAlsUeberbrueckung', 'ausbildungBeiUns', 'elternzeit',
		'leistungArt', 'meldepflichtAgentur', 'regelaltersgrenzeErreicht', 'artDerRente',
		'statusSonstige', 'kinderListe', 'weitereJobsListe', 'vorherigeJobs12',
		'vorherigeJobsListe', 'fuehrerscheinklassen', 'krankenkasseName', 'steuerklNeben',
		'notfallkontaktName', 'notfallkontaktTel', 'gesundheitEinschraenkung',
		'gesundheitDetails', 'verguetung', 'vertreterName', 'vertreterTel',
		'rvMerkblattGelesen', 'rvErklaerung',
	];
	/** @type {Object} */
	const extra = {};
	EXTRA_KEYS.forEach(function (key) {
		const val = data[key];
		if (val === undefined || val === null || val === '') {
			return;
		}
		if (Array.isArray(val) && !val.length) {
			return;
		}
		extra[key] = val;
	});
	if (invite && invite.einladungsProfil) {
		extra.einladungsProfil = invite.einladungsProfil;
	}
	return Object.keys(extra).length ? JSON.stringify(extra) : '';
}
