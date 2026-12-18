/**
 * Formular-Schemas je Einladungsprofil (Abschnitte 1–8) + Validierung.
 * Beschäftigungsart = HR-Einladungsprofil (Magic Link), nicht wählbar durch Bewerber.
 */

/** Fallback-Empfänger / Default-E-Mail wenn Feld leer. */

/** EU/EWR/CH — kein Aufenthaltstitel nötig */
var EU_EWR_CH_ = Object.freeze({
	DE: 1, AT: 1, BE: 1, BG: 1, HR: 1, CY: 1, CZ: 1, DK: 1, EE: 1, FI: 1,
	FR: 1, GR: 1, HU: 1, IE: 1, IT: 1, LV: 1, LT: 1, LU: 1, MT: 1, NL: 1,
	PL: 1, PT: 1, RO: 1, SK: 1, SI: 1, ES: 1, SE: 1, IS: 1, LI: 1, NO: 1, CH: 1,
});

/**
 * @typedef {Object} FieldDef
 * @property {string} key
 * @property {string} label
 * @property {string} type text|email|tel|date|select|radio|checkbox|checkboxes|textarea|number|repeatable
 * @property {boolean} [required]
 * @property {{value: string, label: string, hint?: string}[]} [options]
 * @property {string} [showIfKey]
 * @property {string|boolean|number} [showIfValue]
 * @property {string} [hint]
 * @property {string} [format] iban|steuerId|versnr|bic
 * @property {string} [defaultValue] Vorauswahl wenn Payload leer
 * @property {FieldDef[]} [itemFields]
 * @property {string} [itemLabel]
 * @property {number} [minItems]
 * @property {string} [marker] Marker-Key wenn Feld sichtbar / Bedingung erfüllt
 */

/**
 * @typedef {Object} MarkerDef
 * @property {string} key
 * @property {string} label
 * @property {boolean} [required]
 * @property {string} [showIfKey]
 * @property {string|boolean|number} [showIfValue]
 * @property {string} [hint]
 */

/**
 * @typedef {Object} SectionDef
 * @property {string} id
 * @property {string} title
 * @property {number} [nr]
 * @property {FieldDef[]} fields
 * @property {string} [hint]
 * @property {string} [showIfKey]
 * @property {string|boolean|number} [showIfValue]
 */

/**
 * @param {string} profil
 * @returns {{profil: string, profilLabel: string, title: string, sections: SectionDef[], nachweise: MarkerDef[], needsGuardianSignature: boolean, offerGuardianSignature?: boolean, needsRvMerkblatt: boolean}}
 */
function getSchemaForProfil_(profil) {
	switch (profil) {
		case EINLADUNGS_PROFIL.SCHUELERPRAKTIKUM:
			return schemaSchuelerpraktikum_();
		case EINLADUNGS_PROFIL.GERINGFUEGIG:
			return schemaGeringfuegig_();
		case EINLADUNGS_PROFIL.KURZFRISTIG:
			return schemaKurzfristig_();
		case EINLADUNGS_PROFIL.SV_PFLICHTIG:
		default:
			return schemaSvPflichtig_();
	}
}

/**
 * @param {string} profil
 * @returns {string}
 */
function profilLabel_(profil) {
	switch (profil) {
		case EINLADUNGS_PROFIL.GERINGFUEGIG:
			return 'Geringfügig / Minijob';
		case EINLADUNGS_PROFIL.KURZFRISTIG:
			return 'Kurzfristige Beschäftigung';
		case EINLADUNGS_PROFIL.SCHUELERPRAKTIKUM:
			return 'Schülerpraktikum';
		case EINLADUNGS_PROFIL.SV_PFLICHTIG:
		default:
			return 'Sozialversicherungspflichtig';
	}
}

/**
 * @returns {{value: string, label: string}[]}
 */
function staatsangehoerigkeitOptions_() {
	return [
		{ value: 'DE', label: 'Deutschland' },
		{ value: 'AT', label: 'Österreich' },
		{ value: 'CH', label: 'Schweiz' },
		{ value: 'FR', label: 'Frankreich' },
		{ value: 'IT', label: 'Italien' },
		{ value: 'PL', label: 'Polen' },
		{ value: 'NL', label: 'Niederlande' },
		{ value: 'BE', label: 'Belgien' },
		{ value: 'ES', label: 'Spanien' },
		{ value: 'PT', label: 'Portugal' },
		{ value: 'RO', label: 'Rumänien' },
		{ value: 'GR', label: 'Griechenland' },
		{ value: 'CZ', label: 'Tschechien' },
		{ value: 'HU', label: 'Ungarn' },
		{ value: 'HR', label: 'Kroatien' },
		{ value: 'BG', label: 'Bulgarien' },
		{ value: 'SK', label: 'Slowakei' },
		{ value: 'SI', label: 'Slowenien' },
		{ value: 'DK', label: 'Dänemark' },
		{ value: 'SE', label: 'Schweden' },
		{ value: 'FI', label: 'Finnland' },
		{ value: 'IE', label: 'Irland' },
		{ value: 'LU', label: 'Luxemburg' },
		{ value: 'NO', label: 'Norwegen (EWR)' },
		{ value: 'IS', label: 'Island (EWR)' },
		{ value: 'LI', label: 'Liechtenstein (EWR)' },
		{ value: 'Andere', label: 'Andere (bitte angeben)' },
	];
}

/**
 * @param {Object} data
 * @returns {boolean}
 */
function isEuEwrChNationality_(data) {
	const code = String((data && data.staatsangehoerigkeit) || '').trim().toUpperCase();
	if (!code || code === 'ANDERE') {
		return false;
	}
	return !!EU_EWR_CH_[code];
}

/**
 * Aufenthaltstitel nur bei ausgefüllter Staatsangehörigkeit außerhalb EU/EWR/CH (inkl. „Andere“).
 * Leere / unset Staatsangehörigkeit → kein Marker.
 * @param {Object} data
 * @returns {boolean}
 */
function needsAufenthaltstitel_(data) {
	const code = String((data && data.staatsangehoerigkeit) || '').trim();
	if (!code) {
		return false;
	}
	return !isEuEwrChNationality_(data);
}

/**
 * Alter aus Geburtsdatum (volle Jahre).
 * @param {string|Date} gebDatum
 * @returns {number|null}
 */
function ageFromGebDatum_(gebDatum) {
	if (!gebDatum) {
		return null;
	}
	const d = gebDatum instanceof Date ? gebDatum : new Date(String(gebDatum));
	if (isNaN(d.getTime())) {
		return null;
	}
	const now = new Date();
	let age = now.getFullYear() - d.getFullYear();
	const m = now.getMonth() - d.getMonth();
	if (m < 0 || (m === 0 && now.getDate() < d.getDate())) {
		age--;
	}
	return age;
}

/**
 * @param {string|Date} gebDatum
 * @returns {boolean}
 */
function isMinderjaehrigFromGebDatum_(gebDatum) {
	const age = ageFromGebDatum_(gebDatum);
	return age != null && age < 18;
}

/**
 * Religionsschlüssel Finanzverwaltung (ELStAM) — Dropdown-Werte = offizielle Keys.
 * @returns {{value: string, label: string}[]}
 */
function kirchenzugOptions_() {
	return [
		{ value: 'nein', label: 'keine / —' },
		{ value: 'ak', label: 'altkatholisch (ak)' },
		{ value: 'ev', label: 'evangelisch (ev)' },
		{ value: 'fg', label: 'freireligiöse Gemeinde (fg)' },
		{ value: 'fr', label: 'französisch-reformiert (fr)' },
		{ value: 'is', label: 'israelitisch (is)' },
		{ value: 'jd', label: 'jüdisch (jd)' },
		{ value: 'lt', label: 'evangelisch-lutherisch (lt)' },
		{ value: 'rf', label: 'evangelisch-reformiert (rf)' },
		{ value: 'rk', label: 'römisch-katholisch (rk)' },
		{ value: 'un', label: 'unitarisch-protestantisch (un)' },
	];
}

/** showIf für Kirchensteuersatz (alle steuerpflichtigen Konfessionen) */
var KIRCHENSTEUER_SHOW_IF_ = 'ak|ev|fg|fr|is|jd|lt|rf|rk|un';

/**
 * Alte Punkt-Codes / Aliase → offizielle Religionsschlüssel.
 * @param {string} raw
 * @returns {string}
 */
function normalizeKirchenzug_(raw) {
	const v = String(raw || '').trim().toLowerCase();
	if (!v) {
		return '';
	}
	const map = {
		'nein': 'nein',
		'—': 'nein',
		'-': 'nein',
		'ak': 'ak',
		'ak.': 'ak',
		'ev': 'ev',
		'ev.': 'ev',
		'fg': 'fg',
		'fg.': 'fg',
		'fs': 'fg',
		'fs.': 'fg',
		'fr': 'fr',
		'is': 'is',
		'is.': 'is',
		'isr': 'is',
		'jd': 'jd',
		'js': 'jd',
		'ib': 'jd',
		'iw': 'jd',
		'il': 'jd',
		'lt': 'lt',
		'rf': 'rf',
		'rk': 'rk',
		'r.k.': 'rk',
		'r.k': 'rk',
		'un': 'un',
	};
	return map[v] || v;
}

/** @returns {{value: string, label: string}[]} */
function kkOptions_() {
	const base = [
		'DAK', 'SVLFG', 'IKK classic', 'TK', 'AOK', 'Securvita BKK', 'BEK', 'Barmer',
		'BKK24', 'AOK Nordost', 'Daimler BKK', 'AOK Plus', 'KKH', 'EK Barmer', 'BKK MKK',
	];
	base.push('Andere');
	return base.map((v) => ({ value: v, label: v }));
}

/** BDA-/DEÜV-relevante Status bei Beschäftigungsbeginn (Matrix V 4.0) */
function statusBeiBeginnOptions_() {
	return [
		{ value: 'schueler', label: 'Schüler / Schülerin (über 15)' },
		{ value: 'student', label: 'Student / Studentin' },
		{ value: 'schulentlassen', label: 'Schulentlassen (ohne Berufsausbildung)' },
		{ value: 'auszubildender', label: 'Auszubildende/r' },
		{ value: 'arbeitnehmer_haupt', label: 'Arbeitnehmer/in mit Hauptbeschäftigung' },
		{ value: 'beamter', label: 'Beamte/r / Richter/in / Soldat/in' },
		{ value: 'arbeitslos', label: 'Arbeitslos / arbeitssuchend' },
		{ value: 'altersvollrentner', label: 'Altersvollrentner/in' },
		{ value: 'erwerbsminderungsrente', label: 'Bezieher/in Erwerbsminderungsrente' },
		{ value: 'hausfrau', label: 'Ohne Beschäftigung (nicht arbeitssuchend)' },
		{ value: 'sonstige', label: 'Sonstige' },
	];
}

function jobArtOptions_() {
	return [
		{ value: 'sv', label: 'SV-pflichtig' },
		{ value: 'minijob', label: 'Minijob / geringfügig' },
		{ value: 'kurzfristig', label: 'Kurzfristig' },
		{ value: 'sonstige', label: 'Sonstige' },
	];
}

function jobItemFields_() {
	return [
		{ key: 'arbeitgeber', label: 'Name Arbeitgeber', type: 'text', required: true },
		{ key: 'art', label: 'Art der Beschäftigung', type: 'select', required: true, options: jobArtOptions_() },
		{ key: 'von', label: 'Von', type: 'date', required: true },
		{ key: 'bis', label: 'Bis', type: 'date', required: false, hint: 'Leer = laufend' },
		{ key: 'stdWoche', label: 'Stunden / Woche', type: 'number', required: true },
	];
}

/* ——— Abschnitt 1: Persönliche Angaben ——— */

function sectionPerson_() {
	return {
		id: 'person',
		nr: 1,
		title: '1. Persönliche Angaben',
		fields: [
			{ key: 'anrede', label: 'Anrede', type: 'select', required: true, options: [
				{ value: 'F', label: 'Frau' },
				{ value: 'H', label: 'Herr' },
				{ value: 'Div', label: 'Divers' },
				{ value: 'ka', label: 'keine Angabe' },
			]},
			{ key: 'vorname', label: 'Vorname', type: 'text', required: true },
			{ key: 'name', label: 'Nachname', type: 'text', required: true },
			{ key: 'namenGeb', label: 'Geburtsname (falls abweichend)', type: 'text', required: false },
			{ key: 'strasse', label: 'Straße', type: 'text', required: true },
			{ key: 'hausnr', label: 'Hausnummer', type: 'text', required: true },
			{ key: 'plz', label: 'PLZ', type: 'text', required: true },
			{ key: 'ort', label: 'Ort', type: 'text', required: true },
			{ key: 'email', label: 'E-Mail', type: 'email', required: false },
			{ key: 'telefonnr', label: 'Telefon', type: 'tel', required: false },
			{ key: 'gebDatum', label: 'Geburtsdatum', type: 'date', required: true },
			{ key: 'geburtsort', label: 'Geburtsort', type: 'text', required: true },
			{
				key: 'staatsangehoerigkeit',
				label: 'Staatsangehörigkeit',
				type: 'select',
				required: true,
				options: staatsangehoerigkeitOptions_(),
				hint: 'Außerhalb EU/EWR/CH wird ein Aufenthaltstitel benötigt',
			},
			{
				key: 'staatsangehoerigkeitAndere',
				label: 'Staatsangehörigkeit (Angabe)',
				type: 'text',
				required: true,
				showIfKey: 'staatsangehoerigkeit',
				showIfValue: 'Andere',
			},
			{
				key: 'geschlecht',
				label: 'Geschlecht',
				type: 'select',
				required: true,
				options: [
					{ value: 'weiblich', label: 'weiblich' },
					{ value: 'maennlich', label: 'männlich' },
					{ value: 'divers', label: 'divers' },
					{ value: 'ka', label: 'keine Angabe' },
				],
			},
			{
				key: 'familienstand',
				label: 'Familienstand',
				type: 'select',
				required: true,
				options: [
					{ value: 'ledig', label: 'ledig' },
					{ value: 'verheiratet', label: 'verheiratet' },
					{ value: 'geschieden', label: 'geschieden' },
					{ value: 'verwitwet', label: 'verwitwet' },
					{ value: 'lebenspartnerschaft', label: 'eingetragene Lebenspartnerschaft' },
				],
			},
			{
				key: 'schwerbehinderung',
				label: 'Schwerbehinderung?',
				type: 'radio',
				required: true,
				options: [
					{ value: 'nein', label: 'Nein' },
					{ value: 'ja', label: 'Ja' },
				],
			},
			{
				key: 'schwerbehinderungGrad',
				label: 'Grad der Behinderung (GdB)',
				type: 'text',
				required: true,
				showIfKey: 'schwerbehinderung',
				showIfValue: 'ja',
			},
			{
				key: 'gleichstellung',
				label: 'Gleichstellung beantragt / genehmigt?',
				type: 'select',
				required: true,
				showIfKey: 'schwerbehinderung',
				showIfValue: 'ja',
				options: [
					{ value: 'ja', label: 'Ja' },
					{ value: 'nein', label: 'Nein' },
					{ value: 'nicht_zutreffend', label: 'nicht zutreffend' },
				],
			},
		],
	};
}

/* ——— Abschnitt 2: Status & Qualifikation ——— */

function sectionStatusQuali_() {
	return {
		id: 'status',
		nr: 2,
		title: '2. Status & Qualifikation',
		fields: [
			{
				key: 'schulabschluss',
				label: 'Höchster Schulabschluss',
				type: 'select',
				required: true,
				options: [
					{ value: 'ohne', label: 'ohne Schulabschluss' },
					{ value: 'hauptschule', label: 'Hauptschulabschluss' },
					{ value: 'mittlere_reife', label: 'Mittlere Reife / Realschulabschluss' },
					{ value: 'abitur', label: 'Abitur / Fachhochschulreife' },
				],
			},
			{
				key: 'berufsausbildung',
				label: 'Höchste Berufsausbildung',
				type: 'select',
				required: true,
				options: [
					{ value: 'ohne', label: 'ohne Berufsausbildung' },
					{ value: 'ausbildung', label: 'anerkannte Berufsausbildung' },
					{ value: 'meister', label: 'Meister / Techniker / Fachwirt' },
					{ value: 'bachelor', label: 'Bachelor' },
					{ value: 'master', label: 'Master / Diplom / Staatsexamen' },
				],
			},
			{
				key: 'statusBeiBeginn',
				label: 'Status bei Beginn der Beschäftigung',
				type: 'select',
				required: true,
				options: statusBeiBeginnOptions_(),
				hint: 'Maßgeblich für Meldungen an die Sozialversicherung',
			},
			{
				key: 'hochschule',
				label: 'Hochschule / Universität',
				type: 'text',
				required: true,
				showIfKey: 'statusBeiBeginn',
				showIfValue: 'student',
			},
			{
				key: 'studiengang',
				label: 'Studiengang',
				type: 'text',
				required: true,
				showIfKey: 'statusBeiBeginn',
				showIfValue: 'student',
			},
			{
				key: 'fachsemester',
				label: 'Aktuelles Fachsemester',
				type: 'number',
				required: true,
				showIfKey: 'statusBeiBeginn',
				showIfValue: 'student',
			},
			{
				key: 'urlaubssemester',
				label: 'Urlaubssemester?',
				type: 'radio',
				required: true,
				showIfKey: 'statusBeiBeginn',
				showIfValue: 'student',
				options: [
					{ value: 'nein', label: 'Nein' },
					{ value: 'ja', label: 'Ja' },
				],
			},
			{
				key: 'artDesStudiums',
				label: 'Art des Studiums',
				type: 'select',
				required: true,
				showIfKey: 'statusBeiBeginn',
				showIfValue: 'student',
				options: [
					{ value: 'vollzeit', label: 'Vollzeit' },
					{ value: 'teilzeit', label: 'Teilzeit' },
					{ value: 'dual', label: 'Dual' },
					{ value: 'fernstudium', label: 'Fernstudium' },
				],
			},
			{
				key: 'dualStudiumsArt',
				label: 'Form des dualen Studiums',
				type: 'radio',
				required: true,
				showIfKey: 'artDesStudiums',
				showIfValue: 'dual',
				hint: 'Die Form entscheidet über die Sozialversicherung (SV).',
				options: [
					{
						value: 'ausbildungsintegrierend',
						label: 'Ausbildungsintegrierendes duales Studium',
						hint: 'SV wie Azubi: KV/PV/RV/AV Pflicht. Minijob-Regeln und Übergangsbereich gelten für die gesamte Dauer nicht.',
					},
					{
						value: 'praxisintegrierend',
						label: 'Praxisintegrierendes duales Studium',
						hint: 'Kein Werkstudentenprivileg. SV hängt davon ab, ob der Praxisbetrieb vergütet.',
					},
				],
			},
			{
				key: 'dualVerguetungPraxis',
				label: 'Erfolgt eine Vergütung durch den Praxisbetrieb?',
				type: 'radio',
				required: true,
				showIfKey: 'dualStudiumsArt',
				showIfValue: 'praxisintegrierend',
				hint: 'Relevant für die sozialversicherungsrechtliche Einordnung.',
				options: [
					{ value: 'ja', label: 'Ja' },
					{ value: 'nein', label: 'Nein' },
				],
			},
			{
				key: 'pflichtpraktikum',
				label: 'Pflichtpraktikum?',
				type: 'radio',
				required: true,
				showIfKey: 'statusBeiBeginn',
				showIfValue: 'student',
				options: [
					{ value: 'nein', label: 'Nein' },
					{ value: 'ja', label: 'Ja' },
				],
			},
			{
				key: 'jobAlsUeberbrueckung',
				label: 'Dient der Job als Überbrückung bis zum Start von Ausbildung/Studium/FSJ?',
				type: 'radio',
				required: true,
				showIfKey: 'statusBeiBeginn',
				showIfValue: 'schulentlassen',
				options: [
					{ value: 'nein', label: 'Nein' },
					{ value: 'ja', label: 'Ja' },
				],
			},
			{
				key: 'ausbildungBeiUns',
				label: 'Ausbildung bei uns auf dem Hof?',
				type: 'radio',
				required: true,
				showIfKey: 'statusBeiBeginn',
				showIfValue: 'auszubildender',
				options: [
					{ value: 'ja', label: 'Ja' },
					{ value: 'nein', label: 'Nein' },
				],
			},
			{
				key: 'elternzeit',
				label: 'Befinden Sie sich aktuell in Elternzeit?',
				type: 'radio',
				required: true,
				showIfKey: 'statusBeiBeginn',
				showIfValue: 'arbeitnehmer_haupt',
				options: [
					{ value: 'nein', label: 'Nein' },
					{ value: 'ja', label: 'Ja' },
				],
			},
			{
				key: 'leistungArt',
				label: 'Art der Leistung',
				type: 'select',
				required: true,
				showIfKey: 'statusBeiBeginn',
				showIfValue: 'arbeitslos',
				options: [
					{ value: 'alg1', label: 'ALG I' },
					{ value: 'buergergeld', label: 'Bürgergeld' },
					{ value: 'sonstiges', label: 'Sonstiges' },
				],
			},
			{
				key: 'meldepflichtAgentur',
				label: 'Ich verpflichte mich, die Aufnahme dieser Beschäftigung unaufgefordert zu melden.',
				type: 'checkbox',
				required: true,
				showIfKey: 'statusBeiBeginn',
				showIfValue: 'arbeitslos',
			},
			{
				key: 'regelaltersgrenzeErreicht',
				label: 'Wurde die gesetzliche Regelaltersgrenze bereits erreicht?',
				type: 'radio',
				required: true,
				showIfKey: 'statusBeiBeginn',
				showIfValue: 'altersvollrentner',
				options: [
					{ value: 'nein', label: 'Nein' },
					{ value: 'ja', label: 'Ja' },
				],
			},
			{
				key: 'artDerRente',
				label: 'Art der Rente?',
				type: 'radio',
				required: true,
				showIfKey: 'statusBeiBeginn',
				showIfValue: 'erwerbsminderungsrente',
				options: [
					{ value: 'volle', label: 'Volle Erwerbsminderung' },
					{ value: 'teilweise', label: 'Teilweise Erwerbsminderung' },
				],
			},
			{
				key: 'statusSonstige',
				label: 'Status bitte angeben',
				type: 'text',
				required: true,
				showIfKey: 'statusBeiBeginn',
				showIfValue: 'sonstige',
			},
			{
				key: 'betrieblicheFahrzeuge',
				label: 'Wirst du für deine Arbeit bei uns betriebliche Fahrzeuge (z. B. Traktor, Lieferwagen) führen?',
				type: 'radio',
				required: true,
				hint: 'Nur bei „Ja“ werden die Führerscheinklassen abgefragt.',
				options: [
					{ value: 'nein', label: 'Nein' },
					{ value: 'ja', label: 'Ja' },
				],
			},
			{
				key: 'fuehrerscheinklassen',
				label: 'Welche Führerscheinklassen besitzt du?',
				type: 'checkboxes',
				required: true,
				showIfKey: 'betrieblicheFahrzeuge',
				showIfValue: 'ja',
				options: [
					{ value: 'B', label: 'B (PKW)' },
					{ value: 'BE', label: 'BE (PKW mit Anhänger)' },
					{ value: 'L', label: 'L (Traktoren bis 40 km/h)' },
					{ value: 'T', label: 'T (Traktoren bis 60 km/h)' },
					{ value: 'C1_C', label: 'C1 / C (LKW)' },
				],
			},
		],
	};
}

/* ——— Abschnitt 3: Steuer & Kinder ——— */

/**
 * @param {string} profil
 * @returns {SectionDef}
 */
/**
 * Geburtsdaten der Kinder (kinderListe) nur für PV-Abschlag.
 * kurzfristig ist SV-frei → nie. geringfuegig: bewusst noch ohne (Minijob-PV ggf. später).
 * @param {string} profil
 * @returns {boolean}
 */
function needsPvKinderGeburtsdaten_(profil) {
	return profil === EINLADUNGS_PROFIL.SV_PFLICHTIG;
}

function sectionSteuerKinder_(profil) {
	const isMiniOrKurz =
		profil === EINLADUNGS_PROFIL.GERINGFUEGIG || profil === EINLADUNGS_PROFIL.KURZFRISTIG;

	/** @type {FieldDef[]} */
	const fields = [
		{
			key: 'steuerIdentnr',
			label: 'Steuer-Identifikationsnummer',
			type: 'text',
			required: true,
			format: 'steuerId',
		},
		{
			key: 'kirchenzug',
			label: 'Konfession / Kirchenzugehörigkeit (ELStAM)',
			type: 'select',
			required: true,
			options: kirchenzugOptions_(),
		},
		{
			key: 'kst',
			label: 'Kirchensteuersatz',
			type: 'select',
			required: false,
			showIfKey: 'kirchenzug',
			showIfValue: KIRCHENSTEUER_SHOW_IF_,
			options: [
				{ value: '8%', label: '8 % (BaWü/Bayern)' },
				{ value: '9%', label: '9 %' },
			],
		},
	];

	if (isMiniOrKurz) {
		fields.push({
			key: 'versteuerungArt',
			label: 'Versteuerung',
			type: 'radio',
			required: true,
			defaultValue: 'steuer_id',
			options: [
				{ value: 'steuer_id', label: 'Abrechnung über Steuer-ID (ELStAM)' },
				{ value: 'pauschal', label: 'Pauschalversteuerung durch Arbeitgeber' },
			],
			hint: 'Bei Pauschalversteuerung entfällt die Steuerklassenwahl hier',
		});
		fields.push({
			key: 'abrechnungAls',
			label: 'Abrechnung bei uns als',
			type: 'radio',
			required: true,
			defaultValue: 'haupt',
			showIfKey: 'versteuerungArt',
			showIfValue: 'steuer_id',
			options: [
				{ value: 'haupt', label: 'Hauptarbeitgeber (Steuerklasse 1–5)' },
				{ value: 'neben', label: 'Nebenarbeitgeber (Steuerklasse 6)' },
			],
		});
	} else {
		fields.push({
			key: 'abrechnungAls',
			label: 'Abrechnung bei uns als',
			type: 'radio',
			required: true,
			defaultValue: 'haupt',
			options: [
				{ value: 'haupt', label: 'Hauptarbeitgeber (Steuerklasse 1–5)' },
				{ value: 'neben', label: 'Nebenarbeitgeber (Steuerklasse 6)' },
			],
			hint: 'Entscheidend für die Steuerklasse',
		});
	}

	fields.push(
		{
			key: 'steuerkl',
			label: 'Steuerklasse (ELStAM)',
			type: 'select',
			required: true,
			showIfKey: 'abrechnungAls',
			showIfValue: 'haupt',
			options: [
				{ value: '1', label: '1' }, { value: '2', label: '2' }, { value: '3', label: '3' },
				{ value: '4', label: '4' }, { value: '5', label: '5' },
			],
		},
		{
			key: 'steuerklNeben',
			label: 'Steuerklasse',
			type: 'select',
			required: true,
			showIfKey: 'abrechnungAls',
			showIfValue: 'neben',
			options: [{ value: '6', label: '6 (Nebenarbeitgeber)' }],
			hint: 'Bei Nebenarbeitgeber fest Steuerklasse 6',
		},
		{
			key: 'kinder',
			label: 'Kinder vorhanden?',
			type: 'radio',
			required: true,
			options: [
				{ value: 'nein', label: 'Nein' },
				{ value: 'ja', label: 'Ja' },
			],
		},
		{
			key: 'kfb',
			label: 'Kinderfreibeträge (ELStAM)',
			type: 'select',
			required: true,
			showIfKey: 'kinder',
			showIfValue: 'ja',
			options: [
				{ value: '0', label: '0' }, { value: '0,5', label: '0,5' }, { value: '1', label: '1' },
				{ value: '1,5', label: '1,5' }, { value: '2', label: '2' }, { value: '2,5', label: '2,5' },
				{ value: '3', label: '3' },
			],
		},
	);

	if (needsPvKinderGeburtsdaten_(profil)) {
		fields.push({
			key: 'kinderListe',
			label: 'Geburtsdaten aller Kinder unter 25',
			type: 'repeatable',
			required: true,
			showIfKey: 'kinder',
			showIfValue: 'ja',
			itemLabel: 'Kind',
			minItems: 1,
			hint: 'Für die Pflegeversicherung: Geburtsdatum jedes Kindes unter 25',
			itemFields: [
				{ key: 'geburtsdatum', label: 'Geburtsdatum', type: 'date', required: true },
			],
		});
	}

	return {
		id: 'steuer',
		nr: 3,
		title: '3. Steuer & Kinder',
		fields: fields,
	};
}

/* ——— Abschnitt 4: Sozialversicherung ——— */

/**
 * @param {string} profil
 * @returns {SectionDef}
 */
function sectionSv_(profil) {
	const kvShowGesetzlich = 'gesetzlich_pflicht|familienversichert|freiwillig_gesetzlich';

	/** @type {FieldDef[]} */
	const fields = [
		{
			key: 'versnr',
			label: 'Sozialversicherungsnummer / Rentenversicherungsnummer',
			type: 'text',
			required: true,
			format: 'versnr',
			hint: 'Format z. B. 12 123456 A 123 — muss zum Geburtsdatum passen',
		},
		{
			key: 'kvArt',
			label: 'Art der Krankenversicherung',
			type: 'select',
			required: true,
			options: [
				{ value: 'gesetzlich_pflicht', label: 'gesetzlich pflichtversichert' },
				{ value: 'familienversichert', label: 'familienversichert' },
				{ value: 'freiwillig_gesetzlich', label: 'freiwillig gesetzlich' },
				{ value: 'privat', label: 'privat versichert' },
			],
		},
		{
			key: 'krankenkasse',
			label: 'Krankenkasse',
			type: 'select',
			required: true,
			showIfKey: 'kvArt',
			showIfValue: kvShowGesetzlich,
			options: kkOptions_(),
		},
		{
			key: 'krankenkasseName',
			label: 'Name der Krankenkasse',
			type: 'text',
			required: true,
			showIfKey: 'krankenkasse',
			showIfValue: 'Andere',
			hint: 'Bitte vollständigen Namen angeben',
		},
	];

	if (profil === EINLADUNGS_PROFIL.GERINGFUEGIG) {
		fields.push(
			{
				key: 'rvBefreiung',
				label: 'Antrag auf Befreiung von der Rentenversicherungspflicht?',
				type: 'radio',
				required: true,
				options: [
					{ value: 'nein', label: 'Nein — RV-Pflicht bleibt' },
					{ value: 'ja', label: 'Ja — Befreiung beantragen' },
				],
			},
			{
				key: 'rvMerkblattGelesen',
				label: 'Ich habe das Merkblatt zur RV-Befreiung gelesen und verstanden',
				type: 'checkbox',
				required: false,
				showIfKey: 'rvBefreiung',
				showIfValue: 'ja',
			},
			{
				key: 'rvErklaerung',
				label: 'Ich beantrage die Befreiung von der Rentenversicherungspflicht im Minijob gemäß § 6 Abs. 1b SGB VI',
				type: 'checkbox',
				required: false,
				showIfKey: 'rvBefreiung',
				showIfValue: 'ja',
			},
		);
	}

	return {
		id: 'sv',
		nr: 4,
		title: '4. Sozialversicherung',
		fields: fields,
	};
}

/* ——— Abschnitt 5: Neben- und Vorbeschäftigungen ——— */

/**
 * @param {{simplified?: boolean, vorherigeContext?: 'kurzfristig'|'student'}} [opts]
 * @returns {SectionDef}
 */
function sectionVorbeschaeftigung_(opts) {
	const simplified = !!(opts && opts.simplified);
	if (simplified) {
		return {
			id: 'vorbeschaeftigung',
			nr: 5,
			title: '5. Neben- und Vorbeschäftigungen',
			hint: 'Beim Schülerpraktikum optional — nur ausfüllen, falls relevant.',
			fields: [
				{
					key: 'mehrfachbeschaeftigung',
					label: 'Aktuell weitere Jobs / Praktika?',
					type: 'radio',
					required: false,
					options: [
						{ value: 'nein', label: 'Nein' },
						{ value: 'ja', label: 'Ja' },
					],
				},
			],
		};
	}
	const isKurzfristig = (opts && opts.vorherigeContext) === 'kurzfristig';
	// kurzfristig-Profil → Kalenderjahr (70-Tage); sonst Student → 12 Monate (auch auf SV/Minijob).
	// Edge kurzfristig+Student: Profil kurzfristig gewinnt (70-Tage-Regel).
	const vorherigeFrageLabel = isKurzfristig
		? 'Gab es bereits beendete Beschäftigungen im aktuellen Kalenderjahr (seit 1. Januar)?'
		: 'Gab es bereits beendete Beschäftigungen in den letzten 12 Monaten?';
	const vorherigeHint = isKurzfristig
		? 'Wichtig für die 70-Tage-Regel: maßgeblich sind beendete Beschäftigungen im aktuellen Kalenderjahr.'
		: 'Wichtig für die 26-Wochen-Regel / Werkstudentenstatus: maßgeblich sind Beschäftigungen in den letzten 12 Monaten.';
	const vorherigeListeLabel = isKurzfristig
		? 'Beendete Beschäftigungen (Kalenderjahr)'
		: 'Beendete Beschäftigungen (letzte 12 Monate)';
	return {
		id: 'vorbeschaeftigung',
		nr: 5,
		title: '5. Neben- und Vorbeschäftigungen',
		fields: [
			{
				key: 'mehrfachbeschaeftigung',
				label: 'Aktuell weitere Jobs?',
				type: 'radio',
				required: true,
				options: [
					{ value: 'nein', label: 'Nein' },
					{ value: 'ja', label: 'Ja' },
				],
			},
			{
				key: 'weitereJobsListe',
				label: 'Weitere aktuelle Beschäftigungen',
				type: 'repeatable',
				required: true,
				showIfKey: 'mehrfachbeschaeftigung',
				showIfValue: 'ja',
				itemLabel: 'Arbeitgeber',
				minItems: 1,
				itemFields: jobItemFields_(),
			},
			{
				key: 'vorherigeJobs12',
				label: vorherigeFrageLabel,
				type: 'radio',
				required: true,
				showIfKey: '_showVorherigeJobs',
				showIfValue: 'ja',
				options: [
					{ value: 'nein', label: 'Nein' },
					{ value: 'ja', label: 'Ja' },
				],
				hint: vorherigeHint,
			},
			{
				key: 'vorherigeJobsListe',
				label: vorherigeListeLabel,
				type: 'repeatable',
				required: true,
				showIfKey: 'vorherigeJobs12',
				showIfValue: 'ja',
				itemLabel: 'Beschäftigung',
				minItems: 1,
				itemFields: jobItemFields_(),
			},
		],
	};
}

/* ——— Abschnitt 6: Bank ——— */

/**
 * @param {{optional?: boolean, showIfKey?: string, showIfValue?: string}} [opts]
 * @returns {SectionDef}
 */
function sectionBank_(opts) {
	const optional = !!(opts && opts.optional);
	/** @type {SectionDef} */
	const section = {
		id: 'bank',
		nr: 6,
		title: '6. Bankverbindung',
		fields: [
			{
				key: 'bank',
				label: 'IBAN',
				type: 'text',
				required: !optional,
				format: 'iban',
			},
			{
				key: 'bankname',
				label: 'Kreditinstitut / Bankname',
				type: 'text',
				required: false,
				hint: optional
					? 'Optional'
					: 'Bankname oder BIC angeben (mind. eines)',
			},
			{
				key: 'bic',
				label: 'BIC',
				type: 'text',
				required: false,
				format: 'bic',
				hint: optional ? 'Optional' : 'Empfohlen, falls bekannt',
			},
		],
	};
	if (opts && opts.showIfKey) {
		section.showIfKey = opts.showIfKey;
		section.showIfValue = opts.showIfValue;
	}
	if (optional) {
		section.hint = 'Angaben optional — nur falls eine Überweisung erfolgen soll.';
	}
	return section;
}

/* ——— Abschnitt 8: Abschluss (Felder; Signatur in UI) ——— */

/**
 * @param {{vertreterOptional?: boolean}} [opts]
 * @returns {SectionDef}
 */
function sectionAbschluss_(opts) {
	const vertreterOptional = !!(opts && opts.vertreterOptional);
	return {
		id: 'abschluss',
		nr: 8,
		title: '8. Abschluss',
		fields: [
			{
				key: 'rechtlicheErklaerung',
				label: 'Ich versichere, dass meine Angaben wahrheitsgemäß sind. Ich habe die <a href="#dsgvoModal" class="link-modal">Datenschutzhinweise (Art. 13 DSGVO)</a> zur Kenntnis genommen. Mir ist bewusst, dass die Verarbeitung meiner Daten – einschließlich besonderer Kategorien wie Konfession oder Schwerbehinderung – zur Personalverwaltung und Erfüllung rechtlicher Pflichten erforderlich ist.',
				type: 'checkbox',
				required: true,
			},
			{
				key: 'vertreterName',
				label: 'Name gesetzliche Vertretung',
				type: 'text',
				required: !vertreterOptional,
				showIfKey: '_minderjaehrig',
				showIfValue: 'ja',
				hint: vertreterOptional ? 'Optional beim Schülerpraktikum' : undefined,
			},
			{
				key: 'vertreterTel',
				label: 'Telefon gesetzliche Vertretung',
				type: 'tel',
				required: false,
				showIfKey: '_minderjaehrig',
				showIfValue: 'ja',
			},
		],
	};
}

/**
 * Status-Matrix V 4.0: abgeleitete Flags für bedingte Upload-Marker.
 * @param {string} [profil]
 * @param {Object} data
 * @returns {Object} Flags als 'ja'|'nein'
 */
function statusMatrixDerivedFlags_(profil, data) {
	const status = String((data && data.statusBeiBeginn) || '');
	const isPraktik = profil === EINLADUNGS_PROFIL.SCHUELERPRAKTIKUM;
	return {
		_studienPruefungsordnung:
			!isPraktik && status === 'student' && String(data.pflichtpraktikum || '') === 'ja' ? 'ja' : 'nein',
		_zusageEinschreibung:
			!isPraktik && status === 'schulentlassen' && String(data.jobAlsUeberbrueckung || '') === 'ja'
				? 'ja'
				: 'nein',
		_nebenttaetigkeitsgenehmigung:
			!isPraktik && status === 'auszubildender' && String(data.ausbildungBeiUns || '') === 'nein'
				? 'ja'
				: 'nein',
		_nebenttaetigkeitsgenehmigungHaupt:
			!isPraktik && status === 'arbeitnehmer_haupt' ? 'ja' : 'nein',
	};
}

/**
 * Smart-Upload-Marker aus Abschnitten 1–6 (+ Status-Matrix V 4.0).
 * @param {string} profil
 * @returns {MarkerDef[]}
 */
function buildMarkers_(profil) {
	if (profil === EINLADUNGS_PROFIL.SCHUELERPRAKTIKUM) {
		return [
			{
				key: 'praktikumsvertrag',
				label: 'Praktikumsvertrag / Bestätigung der Schule',
				required: false,
				hint: 'Bitte lade hier die offizielle Praktikumsvereinbarung deiner Schule hoch. (Erforderlich für den Versicherungsschutz).',
			},
		];
	}

	/** @type {MarkerDef[]} */
	const markers = [
		{
			key: 'aufenthaltstitel',
			label: 'Aufenthaltstitel',
			required: false,
			showIfKey: '_nichtEuEwrCh',
			showIfValue: 'ja',
			hint: 'Bei Staatsangehörigkeit außerhalb EU/EWR/CH',
		},
		{
			key: 'schwerbehindertenausweis',
			label: 'Schwerbehindertenausweis / Gleichstellungsbescheid',
			required: false,
			showIfKey: 'schwerbehinderung',
			showIfValue: 'ja',
		},
		{
			key: 'privatKv',
			label: 'Nachweis private Krankenversicherung',
			required: false,
			showIfKey: 'kvArt',
			showIfValue: 'privat',
		},
		{
			key: 'schulbescheinigung',
			label: 'Schulbescheinigung',
			required: false,
			showIfKey: 'statusBeiBeginn',
			showIfValue: 'schueler',
			hint: 'Bitte lade hier eine aktuelle Schulbescheinigung für das laufende Schuljahr hoch.',
		},
		{
			key: 'immatrikulation',
			label: 'Immatrikulationsbescheinigung',
			required: false,
			showIfKey: 'statusBeiBeginn',
			showIfValue: 'student',
			hint: 'Bei Status Student',
		},
		{
			key: 'studien_pruefungsordnung',
			label: 'Studien-/Prüfungsordnung der Uni',
			required: false,
			showIfKey: '_studienPruefungsordnung',
			showIfValue: 'ja',
			hint: 'Bei Pflichtpraktikum — Studien-/Prüfungsordnung der Hochschule',
		},
		{
			key: 'zusage_einschreibung',
			label: 'Zusage/Einschreibung für Ausbildung/Studium/FSJ',
			required: false,
			showIfKey: '_zusageEinschreibung',
			showIfValue: 'ja',
			hint: 'Wenn der Job als Überbrückung dient',
		},
		{
			key: 'nebenttaetigkeitsgenehmigung',
			label: 'Nebentätigkeitsgenehmigung des Ausbildungsbetriebs',
			required: false,
			showIfKey: '_nebenttaetigkeitsgenehmigung',
			showIfValue: 'ja',
			hint: 'Nach BBiG/Ausbildungsvertrag darf ein Nebenjob nur mit schriftlicher Zustimmung des Ausbildungsbetriebs ausgeübt werden. Bei unter 18 Jahren: Arbeitszeiten Ausbildung + Nebenjob zusammenzählen — JArbSchG-Grenzen dürfen in der Summe nicht überschritten werden.',
		},
		{
			key: 'nebenttaetigkeitsgenehmigung_haupt',
			label: 'Nebentätigkeitsgenehmigung des Hauptarbeitgebers',
			required: false,
			showIfKey: '_nebenttaetigkeitsgenehmigungHaupt',
			showIfValue: 'ja',
			hint: 'Erforderlich nach ArbZG — auch wenn die Tätigkeit beim Luzernenhof als Hauptbeschäftigung abgerechnet wird',
		},
		{
			key: 'nebenttaetigkeitsgenehmigung_dienstherr',
			label: 'Nebentätigkeitsgenehmigung des zuständigen Dienstherrn',
			required: false,
			showIfKey: 'statusBeiBeginn',
			showIfValue: 'beamter',
			hint: 'Schriftliche Genehmigung der Nebentätigkeit durch den Dienstherrn',
		},
		{
			key: 'rentenbescheid',
			label: 'Rentenbescheid',
			required: false,
			showIfKey: 'statusBeiBeginn',
			showIfValue: 'altersvollrentner|erwerbsminderungsrente',
		},
	];

	return markers;
}

function schemaSvPflichtig_() {
	const profil = EINLADUNGS_PROFIL.SV_PFLICHTIG;
	return {
		profil: profil,
		profilLabel: profilLabel_(profil),
		title: 'Personalfragebogen (sozialversicherungspflichtig)',
		sections: [
			sectionPerson_(),
			sectionStatusQuali_(),
			sectionSteuerKinder_(profil),
			sectionSv_(profil),
			sectionVorbeschaeftigung_({ vorherigeContext: 'student' }),
			sectionBank_(),
			sectionAbschluss_(),
		],
		nachweise: buildMarkers_(profil),
		needsGuardianSignature: true,
		needsRvMerkblatt: false,
	};
}

function schemaGeringfuegig_() {
	const profil = EINLADUNGS_PROFIL.GERINGFUEGIG;
	return {
		profil: profil,
		profilLabel: profilLabel_(profil),
		title: 'Personalfragebogen (geringfügige Beschäftigung / Minijob)',
		sections: [
			sectionPerson_(),
			sectionStatusQuali_(),
			sectionSteuerKinder_(profil),
			sectionSv_(profil),
			sectionVorbeschaeftigung_({ vorherigeContext: 'student' }),
			sectionBank_(),
			sectionAbschluss_(),
		],
		nachweise: buildMarkers_(profil),
		needsGuardianSignature: true,
		needsRvMerkblatt: true,
	};
}

function schemaKurzfristig_() {
	const profil = EINLADUNGS_PROFIL.KURZFRISTIG;
	return {
		profil: profil,
		profilLabel: profilLabel_(profil),
		title: 'Personalfragebogen (kurzfristige Beschäftigung)',
		sections: [
			sectionPerson_(),
			sectionStatusQuali_(),
			sectionSteuerKinder_(profil),
			sectionSv_(profil),
			sectionVorbeschaeftigung_({ vorherigeContext: 'kurzfristig' }),
			sectionBank_(),
			sectionAbschluss_(),
		],
		nachweise: buildMarkers_(profil),
		needsGuardianSignature: true,
		needsRvMerkblatt: false,
	};
}

/**
 * Schlankes Personen-Schema nur für Schülerpraktikum.
 * @returns {SectionDef}
 */
function sectionPersonSchuelerpraktikum_() {
	return {
		id: 'person',
		nr: 1,
		title: '1. Persönliche Angaben',
		fields: [
			{
				key: 'anrede',
				label: 'Anrede',
				type: 'select',
				required: true,
				options: [
					{ value: 'F', label: 'Frau' },
					{ value: 'H', label: 'Herr' },
					{ value: 'Div', label: 'Divers' },
					{ value: 'ka', label: 'keine Angabe' },
				],
			},
			{ key: 'vorname', label: 'Vorname', type: 'text', required: true },
			{ key: 'name', label: 'Nachname', type: 'text', required: true },
			{ key: 'strasse', label: 'Straße', type: 'text', required: true },
			{ key: 'hausnr', label: 'Hausnummer', type: 'text', required: true },
			{ key: 'plz', label: 'PLZ', type: 'text', required: true },
			{ key: 'ort', label: 'Ort', type: 'text', required: true },
			{
				key: 'email',
				label: 'E-Mail',
				type: 'email',
				required: false,
			},
			{
				key: 'telefonnr',
				label: 'Telefon Schüler',
				type: 'tel',
				required: false,
			},
			{ key: 'gebDatum', label: 'Geburtsdatum', type: 'date', required: true },
			{
				key: 'notfallkontaktName',
				label: 'Notfallkontakt Name',
				type: 'text',
				required: true,
			},
			{
				key: 'notfallkontaktTel',
				label: 'Telefonnummer im Notfall',
				type: 'tel',
				required: true,
			},
			{
				key: 'gesundheitEinschraenkung',
				label: 'Gibt es gesundheitliche Einschränkungen, Allergien (z.B. Heuschnupfen, Tierhaare) oder eine Schwerbehinderung, auf die wir beim Praktikum achten müssen?',
				type: 'radio',
				required: true,
				options: [
					{ value: 'nein', label: 'Nein' },
					{ value: 'ja', label: 'Ja' },
				],
			},
			{
				key: 'gesundheitDetails',
				label: 'Bitte kurz beschreiben (Einschränkungen / Allergien / Hinweise)',
				type: 'textarea',
				required: true,
				showIfKey: 'gesundheitEinschraenkung',
				showIfValue: 'ja',
			},
			{
				key: 'verguetung',
				label: 'Erfolgt eine Vergütung / Taschengeld?',
				type: 'radio',
				required: true,
				options: [
					{ value: 'nein', label: 'Nein' },
					{ value: 'ja', label: 'Ja' },
				],
				hint: 'Bei „Ja“ erscheinen Bankverbindung, Steuer-ID und Konfession (Pflicht)',
			},
		],
	};
}

/**
 * Steuerangaben nur bei Vergütung / Taschengeld (Schülerpraktikum).
 * @returns {SectionDef}
 */
function sectionSteuerSchuelerpraktikum_() {
	return {
		id: 'steuer',
		nr: 3,
		title: '3. Steuerangaben',
		showIfKey: 'verguetung',
		showIfValue: 'ja',
		fields: [
			{
				key: 'steuerIdentnr',
				label: 'Steuer-Identifikationsnummer',
				type: 'text',
				required: true,
				format: 'steuerId',
			},
			{
				key: 'kirchenzug',
				label: 'Konfession / Kirchenzugehörigkeit (ELStAM)',
				type: 'select',
				required: true,
				options: kirchenzugOptions_(),
			},
			{
				key: 'kst',
				label: 'Kirchensteuersatz',
				type: 'select',
				required: false,
				showIfKey: 'kirchenzug',
				showIfValue: KIRCHENSTEUER_SHOW_IF_,
				options: [
					{ value: '8%', label: '8 % (BaWü/Bayern)' },
					{ value: '9%', label: '9 %' },
				],
			},
		],
	};
}

function schemaSchuelerpraktikum_() {
	const profil = EINLADUNGS_PROFIL.SCHUELERPRAKTIKUM;
	return {
		profil: profil,
		profilLabel: profilLabel_(profil),
		title: 'Praktikantenbogen (Schülerpraktikum)',
		sections: [
			sectionPersonSchuelerpraktikum_(),
			sectionSteuerSchuelerpraktikum_(),
			sectionVorbeschaeftigung_({ simplified: true }),
			sectionBank_({
				optional: false,
				showIfKey: 'verguetung',
				showIfValue: 'ja',
			}),
			sectionAbschluss_({ vertreterOptional: true }),
		],
		nachweise: buildMarkers_(profil),
		needsGuardianSignature: false,
		offerGuardianSignature: true,
		needsRvMerkblatt: false,
	};
}

/**
 * Virtuelle Flags für showIf (Nicht-EU, Minderjährig, …).
 * @param {Object} payload
 * @param {string} [profil]
 * @returns {Object}
 */
function withDerivedShowFlags_(payload, profil) {
	const data = Object.assign({}, payload || {});
	data._nichtEuEwrCh = needsAufenthaltstitel_(data) ? 'ja' : 'nein';
	data._minderjaehrig = isMinderjaehrigFromGebDatum_(data.gebDatum) ? 'ja' : 'nein';
	data.minderjaehrig = data._minderjaehrig;

	if (String(data.betrieblicheFahrzeuge || '') !== 'ja') {
		data.fuehrerscheinklassen = [];
	}

	if (String(data.versteuerungArt || '') === 'pauschal') {
		data.abrechnungAls = '';
		data.steuerkl = '';
		data.steuerklNeben = '';
	}
	if (String(data.abrechnungAls || '') === 'neben') {
		data.steuerklNeben = '6';
		data.steuerkl = '6';
	} else if (String(data.abrechnungAls || '') === 'haupt' && String(data.steuerkl || '') === '6') {
		data.steuerkl = '';
	}

	if (profil === EINLADUNGS_PROFIL.SCHUELERPRAKTIKUM) {
		data.statusBeiBeginn = 'schueler';
		if (String(data.verguetung || '') !== 'ja') {
			data.bank = '';
			data.bankname = '';
			data.bic = '';
			data.steuerIdentnr = '';
			data.kirchenzug = '';
			data.kst = '';
		}
	}

	if (String(data.artDesStudiums || '') !== 'dual') {
		data.dualStudiumsArt = '';
		data.dualVerguetungPraxis = '';
	} else if (String(data.dualStudiumsArt || '') !== 'praxisintegrierend') {
		data.dualVerguetungPraxis = '';
	}

	const matrixFlags = statusMatrixDerivedFlags_(profil, data);
	data._studienPruefungsordnung = matrixFlags._studienPruefungsordnung;
	data._zusageEinschreibung = matrixFlags._zusageEinschreibung;
	data._nebenttaetigkeitsgenehmigung = matrixFlags._nebenttaetigkeitsgenehmigung;
	data._nebenttaetigkeitsgenehmigungHaupt = matrixFlags._nebenttaetigkeitsgenehmigungHaupt;

	const showVorherige =
		profil === EINLADUNGS_PROFIL.KURZFRISTIG ||
		String(data.statusBeiBeginn || '') === 'student';
	data._showVorherigeJobs = showVorherige ? 'ja' : 'nein';
	if (!showVorherige) {
		data.vorherigeJobs12 = '';
		data.vorherigeJobsListe = [];
	}

	return data;
}

/**
 * Leere E-Mail → Default; Andere-KK-Name; Steuerklasse Neben → 6; Repeatables.
 * @param {Object} payload
 * @param {string} [profil]
 * @returns {Object}
 */
function normalizePayloadDefaults_(payload, profil) {
	const data = withDerivedShowFlags_(payload || {}, profil);
	if (!String(data.email || '').trim()) {
		data.email = getFormReplyToEmail_();
	} else {
		data.email = String(data.email).trim().toLowerCase();
	}
	if (data.kirchenzug != null && data.kirchenzug !== '') {
		data.kirchenzug = normalizeKirchenzug_(data.kirchenzug);
	}
	if (String(data.krankenkasse || '') === 'Andere') {
		const name = String(data.krankenkasseName || '').trim();
		if (name) {
			data.krankenkasse = name;
		}
	}
	if (String(data.staatsangehoerigkeit || '') === 'Andere') {
		const nat = String(data.staatsangehoerigkeitAndere || '').trim();
		if (nat) {
			data.staatsangehoerigkeitLabel = nat;
		}
	}
	const isMiniOrKurz =
		profil === EINLADUNGS_PROFIL.GERINGFUEGIG || profil === EINLADUNGS_PROFIL.KURZFRISTIG;
	if (isMiniOrKurz && !String(data.versteuerungArt || '').trim()) {
		data.versteuerungArt = 'steuer_id';
	}
	if (String(data.versteuerungArt || '') === 'pauschal') {
		data.abrechnungAls = '';
		data.steuerkl = '';
		data.steuerklNeben = '';
	} else if (!String(data.abrechnungAls || '').trim()) {
		data.abrechnungAls = 'haupt';
	}
	if (String(data.abrechnungAls || '') === 'neben') {
		data.steuerkl = '6';
		data.steuerklNeben = '6';
	} else if (String(data.abrechnungAls || '') === 'haupt' && data.steuerkl) {
		data.steuerklNeben = '';
	}
	if (String(data.kvArt || '') === 'privat') {
		data.krankenkasse = data.krankenkasse || '';
	}
	if (profil === EINLADUNGS_PROFIL.SCHUELERPRAKTIKUM) {
		data.statusBeiBeginn = 'schueler';
		// Ohne Vergütung: Bank + Steuer/Konfession nicht speichern (Altlasten leeren)
		if (String(data.verguetung || '') !== 'ja') {
			data.bank = '';
			data.bankname = '';
			data.bic = '';
			data.steuerIdentnr = '';
			data.kirchenzug = '';
			data.kst = '';
		}
	}
	// Legacy: studium-Flag aus Status ableiten (Übernahme / ältere Entwürfe)
	if (String(data.statusBeiBeginn || '') === 'student') {
		data.studium = 'ja';
	} else if (data.statusBeiBeginn) {
		data.studium = 'nein';
	}
	['kinderListe', 'weitereJobsListe', 'vorherigeJobsListe', 'fuehrerscheinklassen'].forEach((key) => {
		if (typeof data[key] === 'string') {
			try {
				data[key] = JSON.parse(data[key]);
			} catch (e) {
				data[key] = [];
			}
		}
		if (!Array.isArray(data[key])) {
			data[key] = data[key] ? [data[key]] : [];
		}
	});
	// kurzfristig = SV-frei: keine PV-Kinderdaten speichern (Altlasten leeren)
	if (profil === EINLADUNGS_PROFIL.KURZFRISTIG) {
		data.kinderListe = [];
	}
	// Vorbeschäftigungen nur bei kurzfristig oder Status Student — sonst Altlasten leeren
	if (String(data._showVorherigeJobs || '') !== 'ja') {
		data.vorherigeJobs12 = '';
		data.vorherigeJobsListe = [];
	}
	return data;
}

/**
 * Sichtbare Nachweise / Marker je Antwortstand.
 * @param {MarkerDef[]} nachweise
 * @param {Object} payload
 * @param {string} [profil]
 * @returns {MarkerDef[]}
 */
function filterVisibleNachweise_(nachweise, payload, profil) {
	const data = withDerivedShowFlags_(payload || {}, profil);
	return (nachweise || []).filter((n) => {
		if (!n.showIfKey) {
			return true;
		}
		return matchesShowIf_(data, n);
	});
}

/**
 * @param {MarkerDef[]} visible
 * @param {{key: string, fileId?: string}[]} uploadIds
 * @returns {string[]}
 */
function missingNachweisLabels_(visible, uploadIds) {
	const have = {};
	(uploadIds || []).forEach((u) => {
		if (u && u.key) {
			have[u.key] = true;
		}
	});
	return (visible || []).filter((n) => !have[n.key]).map((n) => n.label);
}

/**
 * @param {string} profil
 * @param {Object} payload
 * @returns {{ok: boolean, missing: string[], invalid: string[]}}
 */
function validatePayloadRequired_(profil, payload) {
	const schema = getSchemaForProfil_(profil);
	const missing = [];
	const invalid = [];
	const data = withDerivedShowFlags_(payload || {}, profil);
	let bankIbanRequiredVisible = false;

	schema.sections.forEach((section) => {
		if (section.showIfKey && !matchesShowIf_(data, section)) {
			return;
		}
		section.fields.forEach((field) => {
			if (field.showIfKey && !matchesShowIf_(data, field)) {
				return;
			}
			if (field.key === 'bank' && field.required) {
				bankIbanRequiredVisible = true;
			}
			if (field.type === 'repeatable') {
				const rows = Array.isArray(data[field.key]) ? data[field.key] : [];
				const minItems = field.minItems != null ? field.minItems : (field.required ? 1 : 0);
				if (field.required && rows.length < minItems) {
					missing.push(field.label);
					return;
				}
				rows.forEach((row, idx) => {
					(field.itemFields || []).forEach((sub) => {
						const val = row && row[sub.key];
						const empty = val === undefined || val === null || String(val).trim() === '';
						if (sub.required && empty) {
							missing.push(field.itemLabel + ' ' + (idx + 1) + ': ' + sub.label);
						}
					});
				});
				return;
			}
			if (field.type === 'checkboxes') {
				const selected = Array.isArray(data[field.key])
					? data[field.key].filter((v) => String(v || '').trim() !== '')
					: [];
				if (field.required && !selected.length) {
					missing.push(field.label);
				}
				return;
			}
			const val = data[field.key];
			const empty = val === undefined || val === null || String(val).trim() === '' || val === false;
			if (field.required && empty) {
				missing.push(field.label);
				return;
			}
			if (empty || !field.format) {
				return;
			}
			const formatOk = validateFieldFormat_(field.format, String(val), data);
			if (!formatOk) {
				invalid.push(field.label);
			}
		});
	});

	const bankname = String(data.bankname || '').trim();
	const bic = String(data.bic || '').trim();
	if (bankIbanRequiredVisible && !bankname && !bic) {
		missing.push('Kreditinstitut / Bankname oder BIC');
	}

	if (String(data.abrechnungAls || '') === 'haupt') {
		const sk = String(data.steuerkl || '');
		if (sk && ['1', '2', '3', '4', '5'].indexOf(sk) < 0) {
			invalid.push('Steuerklasse (ELStAM)');
		}
	}

	if (schema.needsRvMerkblatt && data.rvBefreiung === 'ja') {
		if (!data.rvMerkblattGelesen) {
			missing.push('Merkblatt RV-Befreiung');
		}
		if (!data.rvErklaerung) {
			missing.push('RV-Befreiungserklärung');
		}
	}

	return { ok: missing.length === 0 && invalid.length === 0, missing: missing, invalid: invalid };
}

/**
 * @param {string} format
 * @param {string} value
 * @param {Object} data
 * @returns {boolean}
 */
function validateFieldFormat_(format, value, data) {
	switch (format) {
		case 'iban':
			return isValidIban_(value);
		case 'steuerId':
			return isValidSteuerId_(value);
		case 'versnr':
			return isValidVersicherungsnummer_(value, data.gebDatum);
		case 'bic':
			return isValidBic_(value);
		default:
			return true;
	}
}

/**
 * @param {string} bic
 * @returns {boolean}
 */
function isValidBic_(bic) {
	const cleaned = String(bic || '').replace(/\s+/g, '').toUpperCase();
	if (!cleaned) {
		return true;
	}
	return /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(cleaned);
}

/**
 * Deutsche IBAN (DE + 20 Stellen) mit Mod-97-Prüfsumme.
 * @param {string} iban
 * @returns {boolean}
 */
function isValidIban_(iban) {
	const cleaned = String(iban || '').replace(/\s+/g, '').toUpperCase();
	if (cleaned.length !== 22 || cleaned.indexOf('DE') !== 0) {
		return false;
	}
	if (!/^\d{2}$/.test(cleaned.substr(2, 2))) {
		return false;
	}
	const rearranged = cleaned.substr(4) + cleaned.substr(0, 4);
	let numeric = '';
	for (let i = 0; i < rearranged.length; i++) {
		const ch = rearranged.charAt(i);
		const code = ch.charCodeAt(0);
		if (code >= 65 && code <= 90) {
			numeric += String(code - 55);
		} else {
			numeric += ch;
		}
	}
	let remainder = 0;
	for (let j = 0; j < numeric.length; j++) {
		remainder = (remainder * 10 + Number(numeric.charAt(j))) % 97;
	}
	return remainder === 1;
}

/**
 * Steuer-IdNr: 11 Stellen + Prüfziffer (ISO 7064 MOD 11,10 Variante BMF).
 * @param {string} steuerId
 * @returns {boolean}
 */
function isValidSteuerId_(steuerId) {
	const digits = String(steuerId || '').replace(/\D/g, '');
	if (digits.length !== 11) {
		return false;
	}
	if (digits.charAt(0) === '0') {
		return false;
	}
	if (/^(\d)\1+$/.test(digits)) {
		return false;
	}
	const first10 = digits.substr(0, 10);
	/** @type {Record<string, number>} */
	const counts = {};
	for (let i = 0; i < 10; i++) {
		const d = first10.charAt(i);
		counts[d] = (counts[d] || 0) + 1;
	}
	const freqs = Object.keys(counts).map((k) => counts[k]);
	if (freqs.indexOf(2) < 0 || freqs.some((n) => n > 2)) {
		return false;
	}
	let produkt = 10;
	for (let i = 0; i < 10; i++) {
		let summe = (Number(digits.charAt(i)) + produkt) % 10;
		if (summe === 0) {
			summe = 10;
		}
		produkt = (summe * 2) % 11;
	}
	let pruef = 11 - produkt;
	if (pruef === 10) {
		pruef = 0;
	}
	return pruef === Number(digits.charAt(10));
}

/**
 * RV-Nummer: 12 Zeichen, Geburtsdatum DDMMYY an Position 3–8.
 * @param {string} versnr
 * @param {string} geburtsdatumInput ISO date yyyy-mm-dd
 * @returns {boolean}
 */
function isValidVersicherungsnummer_(versnr, geburtsdatumInput) {
	const cleaned = String(versnr || '').replace(/\s/g, '').toUpperCase();
	if (!/^\d{8}[A-Z]\d{3}$/.test(cleaned)) {
		return false;
	}
	if (!geburtsdatumInput) {
		return false;
	}
	const inputDate = new Date(String(geburtsdatumInput));
	if (isNaN(inputDate.getTime())) {
		return false;
	}
	const dd = String(inputDate.getDate()).padStart(2, '0');
	const mm = String(inputDate.getMonth() + 1).padStart(2, '0');
	const yy = String(inputDate.getFullYear()).slice(-2);
	const geburtsdatum = dd + mm + yy;
	return cleaned.substr(2, 6) === geburtsdatum;
}

/**
 * @param {Object} data
 * @param {{showIfKey?: string, showIfValue?: string|boolean|number}} field
 * @returns {boolean}
 */
function matchesShowIf_(data, field) {
	if (!field.showIfKey) {
		return true;
	}
	const actual = String(data[field.showIfKey] ?? '');
	const expected = String(field.showIfValue ?? '');
	if (expected.indexOf('|') >= 0) {
		return expected.split('|').indexOf(actual) >= 0;
	}
	return actual === expected;
}

/**
 * Merkblatt-Text RV-Befreiung Minijob (Kurzfassung für UI).
 * @returns {string}
 */
function getRvMerkblattText_() {
	return [
		'Merkblatt zur Befreiung von der Rentenversicherungspflicht bei Minijobs',
		'',
		'Bei einer geringfügig entlohnten Beschäftigung besteht grundsätzlich Rentenversicherungspflicht mit einem Eigenanteil der beschäftigten Person.',
		'Auf Antrag kann eine Befreiung von der Rentenversicherungspflicht erfolgen (§ 6 Abs. 1b SGB VI).',
		'',
		'Hinweise:',
		'• Die Befreiung gilt nur für diese Beschäftigung und erst ab dem Kalendermonat des Antragseingangs beim Arbeitgeber (Rückwirkung begrenzt).',
		'• Durch die Befreiung entfällt der eigene Rentenversicherungsbeitrag; der Arbeitgeberanteil bleibt.',
		'• Es werden keine (oder geringere) Pflichtbeitragszeiten erworben — Auswirkungen auf Ansprüche möglich.',
		'• Der Antrag ist schriftlich zu stellen; diese elektronische Erklärung dient der Erfassung und wird zur Akte genommen.',
		'',
		'Bitte lies das Merkblatt vollständig, bevor du die Erklärung abgibst.',
	].join('\n');
}
