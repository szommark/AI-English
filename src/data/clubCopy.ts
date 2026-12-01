import type { Lang } from '../lib/i18n'

/**
 * The on-site English club (/club and the banner on the signed-out home page). Practical
 * details are the site owner's own words (time, venue, size, the poster's lines): keep them verbatim.
 *
 * Sign-up is account-based, for one Wednesday or a whole semester (September–January,
 * February–June); a Wednesday is full at 16. The rules live in
 * supabase/migrations/20261115120000_club_registrations.sql.
 */

/** Platform features a club block continues on; routes open them (signed-out visitors are asked to sign in). */
export type ClubLinkId = 'pronunciation' | 'vocabulary' | 'grammar' | 'scenarios' | 'tutorBot' | 'speaking' | 'lyrics'

export const CLUB_LINK_ROUTES: Record<ClubLinkId, string | null> = {
  pronunciation: '/pronunciation',
  vocabulary: '/vocabulary',
  grammar: '/grammar-coach',
  scenarios: '/conversational-english',
  tutorBot: '/tutor-bot',
  speaking: '/exams',
  // Teacher Toolkit activity, run by the teacher at the club: nothing for a learner to open.
  lyrics: null,
}

export interface ClubBlock {
  /** The block's length, for planning only: the page doesn't show it. */
  minutes: number
  title: string
  text: string
  links: ClubLinkId[]
}

/** What club_register() answers, plus a network error. */
export type ClubResult = 'ok' | 'full' | 'already' | 'invalid' | 'auth' | 'error'

export interface ClubCopy {
  firstBadge: string
  /** Under the wordmark, as on the poster. */
  subtitle: string
  slogan: string
  /** The poster's ribbon. */
  joinUs: string
  themesLabel: string
  themes: string
  whenLabel: string
  when: string
  whereLabel: string
  where: string
  sizeLabel: string
  size: string
  full: string
  /** A Wednesday without a club (holiday or break). */
  closed: string
  /** The hero button: scrolls to the sign-up section. */
  signUp: string
  signUpTitle: string
  signUpIntro: string
  needAccount: string
  createAccount: string
  /** Mail link for people who don't want an account. */
  noAccount: string
  semestersTitle: string
  /** {n} = 1 (September–January) or 2 (February–June). */
  semesterName: string
  /** {n} = Wednesdays left in the semester. */
  sessionsLeft: string
  joinSemester: string
  sessionsTitle: string
  joinSession: string
  registered: string
  registeredSemester: string
  cancel: string
  semesterFull: string
  loading: string
  results: Record<ClubResult, string>
  scheduleTitle: string
  scheduleIntro: string
  linkLabels: Record<ClubLinkId, string>
  /**
   * The six numbered parts of the 60-minute session, in order (the single source of truth is
   * the club event editor's programme: Shadowing, Opening round, Topic work and situational
   * English, Conversation, Panel, Song). Minutes are the defaults for about 12 people.
   */
  blocks: ClubBlock[]
  /** Small heading over the networking block, which follows the session and is not numbered. */
  networkingLabel: string
  /** After part 6, outside the 60 minutes. */
  networking: ClubBlock
  mailSubject: string
  /** Pre-filled email body (sign-up without an account). */
  mailBody: string
  /** Home page banner. */
  banner: { cta: string }
}

const hu: ClubCopy = {
  firstBadge: 'Az első klub',
  subtitle: 'Angol társalgási klub',
  slogan: 'English is a tool. The goal is to connect.',
  joinUs: 'Join us!',
  themesLabel: 'Tematikus alkalmak',
  themes: 'Minden alkalom egy téma köré épül',
  whenLabel: 'Időpont',
  when: 'Minden szerdán 8.30-kor',
  whereLabel: 'Helyszín',
  where: 'Pedró pékség, Vágóhíd utca',
  sizeLabel: 'Létszám',
  size: 'kb. 12 fő',
  full: 'Megtelt',
  closed: 'Szünet',
  signUp: 'Jelentkezem',
  signUpTitle: 'Jelentkezés',
  signUpIntro: 'Jelentkezhetsz egy-egy alkalomra vagy egy egész félévre. Az első félév szeptembertől januárig, a második februártól júniusig tart.',
  needAccount: 'A jelentkezéshez ingyenes Avalon-fiók kell.',
  createAccount: 'Ingyenes regisztráció',
  noAccount: 'Fiók nélkül jelentkeznél? Írj nekünk e-mailt.',
  semestersTitle: 'Félévre',
  semesterName: '{n}. félév',
  sessionsLeft: 'még {n} alkalom',
  joinSemester: 'Jelentkezem a félévre',
  sessionsTitle: 'Alkalomra',
  joinSession: 'Jelentkezem',
  registered: 'Jelentkeztél',
  registeredSemester: 'Félévre jelentkeztél',
  cancel: 'Lemondás',
  semesterFull: 'Valamelyik alkalom már megtelt',
  loading: 'Betöltés…',
  results: {
    ok: 'Köszönjük, jelentkeztél!',
    full: 'Sajnos ez már megtelt.',
    already: 'Erre már jelentkeztél.',
    invalid: 'Erre az időpontra nem lehet jelentkezni.',
    auth: 'A jelentkezéshez jelentkezz be.',
    error: 'Valami hiba történt, próbáld újra.',
  },
  scheduleTitle: 'Egy klubalkalom menete',
  scheduleIntro: 'Minden blokk mellett ott van, melyik Avalon-funkcióval gyakorolhatsz tovább otthon.',
  linkLabels: {
    pronunciation: 'Kiejtés és shadowing',
    vocabulary: 'Szólisták és szókártyák',
    grammar: 'Grammar Coach',
    scenarios: 'Beszélgetős szituációk',
    tutorBot: 'Tutor Bot',
    speaking: 'Szóbeli vizsga gyakorlás',
    lyrics: 'Dalszöveges gap fill',
  },
  blocks: [
    {
      minutes: 10,
      title: 'Shadowing',
      text: 'Egy kiválasztott hangra hangolódunk: öt percig az alkalmazással, aztán öt percig együtt a csoporttal, szavakkal, minimálpárokkal és egy nyelvtörővel.',
      links: ['pronunciation'],
    },
    {
      minutes: 6,
      title: 'Nyitókör: beszélgetés kezdeményezése',
      text: 'Rövid beszélgetőkör arról, hogyan kezdjünk beszélgetést. Új és régi tagoknak egyaránt szól: aki új, bemutatkozik, aki már ismerős, ott folytatja, ahol legutóbb abbahagytuk.',
      links: ['tutorBot'],
    },
    {
      minutes: 12,
      title: 'Témafeldolgozás és szituációs angol',
      text: 'A nap kulcsszavai és kifejezései, majd rövid párbeszédek párban, hétköznapi helyzetekből.',
      links: ['vocabulary', 'grammar', 'scenarios'],
    },
    {
      minutes: 10,
      title: 'Beszélgetés a témáról',
      text: 'Kettesben vagy kiscsoportban beszélgetünk a témáról, a könnyű, személyes kérdésektől a véleményekig.',
      links: ['tutorBot'],
    },
    {
      minutes: 13,
      title: 'Panelbeszélgetés',
      text: 'Tágabb szemszögből nézünk a témára: néhány résztvevő a csoport előtt beszélget róla, aztán a közönség kérdez.',
      links: ['speaking'],
    },
    {
      minutes: 9,
      title: 'Dal',
      text: 'Egy témába illő dal: a hiányzó szavak kiegészítése hallás után, és egy rövid beszélgetés a dalról.',
      links: ['lyrics'],
    },
  ],
  networkingLabel: 'Az alkalom után',
  networking: {
    minutes: 20,
    title: 'Networking',
    text: 'Kötetlen beszélgetés angolul az alkalom után, ismerkedés a többi résztvevővel.',
    links: [],
  },
  mailSubject: 'Jelentkezés: Avalon angol klub',
  mailBody: 'Szia!\n\nSzeretnék jelentkezni az Avalon angol klubra.\n\nNevem:\nAngoltudásom szintje:\n\nKöszönöm!',
  banner: { cta: 'Részletek / Jelentkezem' },
}

const en: ClubCopy = {
  firstBadge: 'Our first club',
  subtitle: 'English conversation club',
  slogan: 'English is a tool. The goal is to connect.',
  joinUs: 'Join us!',
  themesLabel: 'Themed sessions',
  themes: 'Every session is built around a topic',
  whenLabel: 'When',
  when: 'Every Wednesday 8.30',
  whereLabel: 'Where',
  where: 'Pedró pékség, Vágóhíd utca',
  sizeLabel: 'Group size',
  size: 'about 12 people',
  full: 'Full',
  closed: 'No club',
  signUp: 'Sign me up',
  signUpTitle: 'Sign-up',
  signUpIntro: 'You can sign up for a single session or for a whole semester. The first semester runs from September to January, the second from February to June.',
  needAccount: 'To sign up you need a free Avalon account.',
  createAccount: 'Create a free account',
  noAccount: 'Rather sign up without an account? Email us.',
  semestersTitle: 'For a semester',
  semesterName: 'Semester {n}',
  sessionsLeft: '{n} sessions left',
  joinSemester: 'Sign me up for the semester',
  sessionsTitle: 'For a session',
  joinSession: 'Sign me up',
  registered: 'You’re signed up',
  registeredSemester: 'Signed up for the semester',
  cancel: 'Cancel',
  semesterFull: 'One of the sessions is already full',
  loading: 'Loading…',
  results: {
    ok: 'Thank you, you’re signed up!',
    full: 'Sorry, this is already full.',
    already: 'You’re already signed up for this.',
    invalid: 'You can’t sign up for this date.',
    auth: 'Please sign in to sign up.',
    error: 'Something went wrong, please try again.',
  },
  scheduleTitle: 'How a club session runs',
  scheduleIntro: 'Next to each block you can see which Avalon feature lets you keep practising at home.',
  linkLabels: {
    pronunciation: 'Pronunciation and shadowing',
    vocabulary: 'Word lists and flashcards',
    grammar: 'Grammar Coach',
    scenarios: 'Conversation scenarios',
    tutorBot: 'Tutor Bot',
    speaking: 'Speaking exam practice',
    lyrics: 'Song lyrics gap fill',
  },
  blocks: [
    {
      minutes: 10,
      title: 'Shadowing',
      text: 'We tune in to one target sound: five minutes with the app, then five together as a group, with words, minimal pairs and a tongue twister.',
      links: ['pronunciation'],
    },
    {
      minutes: 6,
      title: 'Opening round: starting a conversation',
      text: 'A short talking round on how to start a conversation. It suits new and long-standing members alike: newcomers introduce themselves, regulars pick up where we left off last time.',
      links: ['tutorBot'],
    },
    {
      minutes: 12,
      title: 'Topic work and situational English',
      text: 'The day’s key words and phrases, then short role-plays in pairs from everyday situations.',
      links: ['vocabulary', 'grammar', 'scenarios'],
    },
    {
      minutes: 10,
      title: 'Conversation on the topic',
      text: 'Talking about the topic one-to-one or in small groups, from easy personal questions to opinions.',
      links: ['tutorBot'],
    },
    {
      minutes: 13,
      title: 'Panel discussion',
      text: 'A wider look at the topic: a few participants discuss it in front of the group, then the audience asks questions.',
      links: ['speaking'],
    },
    {
      minutes: 9,
      title: 'Song',
      text: 'A song that fits the topic: filling in the missing words by ear, then a short chat about the song.',
      links: ['lyrics'],
    },
  ],
  networkingLabel: 'After the session',
  networking: {
    minutes: 20,
    title: 'Networking',
    text: 'Relaxed conversation in English after the session, getting to know the other participants.',
    links: [],
  },
  mailSubject: 'Sign-up: Avalon English Club',
  mailBody: 'Hi,\n\nI’d like to sign up for the Avalon English Club.\n\nMy name:\nMy English level:\n\nThank you!',
  banner: { cta: 'Details / Sign me up' },
}

const de: ClubCopy = {
  firstBadge: 'Unser erster Club',
  subtitle: 'Englischer Konversationsclub',
  slogan: 'English is a tool. The goal is to connect.',
  joinUs: 'Join us!',
  themesLabel: 'Thematische Treffen',
  themes: 'Jedes Treffen dreht sich um ein Thema',
  whenLabel: 'Wann',
  when: 'Jeden Mittwoch um 8.30 Uhr',
  whereLabel: 'Wo',
  where: 'Pedró pékség, Vágóhíd utca',
  sizeLabel: 'Gruppengröße',
  size: 'ca. 12 Personen',
  full: 'Ausgebucht',
  closed: 'Kein Treffen',
  signUp: 'Ich melde mich an',
  signUpTitle: 'Anmeldung',
  signUpIntro: 'Du kannst dich für ein einzelnes Treffen oder für ein ganzes Semester anmelden. Das erste Semester geht von September bis Januar, das zweite von Februar bis Juni.',
  needAccount: 'Für die Anmeldung brauchst du ein kostenloses Avalon-Konto.',
  createAccount: 'Kostenlos registrieren',
  noAccount: 'Lieber ohne Konto anmelden? Schreib uns eine E-Mail.',
  semestersTitle: 'Für ein Semester',
  semesterName: '{n}. Semester',
  sessionsLeft: 'noch {n} Treffen',
  joinSemester: 'Für das Semester anmelden',
  sessionsTitle: 'Für ein Treffen',
  joinSession: 'Anmelden',
  registered: 'Du bist angemeldet',
  registeredSemester: 'Für das Semester angemeldet',
  cancel: 'Absagen',
  semesterFull: 'Eines der Treffen ist schon ausgebucht',
  loading: 'Wird geladen…',
  results: {
    ok: 'Danke, du bist angemeldet!',
    full: 'Leider schon ausgebucht.',
    already: 'Dafür bist du schon angemeldet.',
    invalid: 'Für diesen Termin ist keine Anmeldung möglich.',
    auth: 'Bitte melde dich an, um dich einzutragen.',
    error: 'Etwas ist schiefgelaufen, bitte versuch es noch einmal.',
  },
  scheduleTitle: 'So läuft ein Clubtreffen ab',
  scheduleIntro: 'Neben jedem Block steht, mit welcher Avalon-Funktion du zu Hause weiterüben kannst.',
  linkLabels: {
    pronunciation: 'Aussprache und Shadowing',
    vocabulary: 'Wortlisten und Karteikarten',
    grammar: 'Grammar Coach',
    scenarios: 'Gesprächsszenarien',
    tutorBot: 'Tutor Bot',
    speaking: 'Mündliche Prüfung üben',
    lyrics: 'Lückentext mit Songtext',
  },
  blocks: [
    {
      minutes: 10,
      title: 'Shadowing',
      text: 'Wir stimmen uns auf einen Ziellaut ein: fünf Minuten mit der App, dann fünf gemeinsam in der Gruppe, mit Wörtern, Minimalpaaren und einem Zungenbrecher.',
      links: ['pronunciation'],
    },
    {
      minutes: 6,
      title: 'Eröffnungsrunde: ein Gespräch beginnen',
      text: 'Eine kurze Gesprächsrunde dazu, wie man ein Gespräch beginnt. Sie passt für neue und langjährige Mitglieder: Neue stellen sich vor, Bekannte machen dort weiter, wo wir zuletzt aufgehört haben.',
      links: ['tutorBot'],
    },
    {
      minutes: 12,
      title: 'Themenarbeit und Englisch für Alltagssituationen',
      text: 'Die wichtigsten Wörter und Wendungen des Tages, dann kurze Rollenspiele in Paaren aus Alltagssituationen.',
      links: ['vocabulary', 'grammar', 'scenarios'],
    },
    {
      minutes: 10,
      title: 'Gespräch zum Thema',
      text: 'Zu zweit oder in Kleingruppen sprechen wir über das Thema, von einfachen persönlichen Fragen bis zu Meinungen.',
      links: ['tutorBot'],
    },
    {
      minutes: 13,
      title: 'Podiumsdiskussion',
      text: 'Ein weiterer Blick auf das Thema: Einige Teilnehmende diskutieren vor der Gruppe, danach stellt das Publikum Fragen.',
      links: ['speaking'],
    },
    {
      minutes: 9,
      title: 'Song',
      text: 'Ein passender Song: die fehlenden Wörter nach Gehör ergänzen, danach ein kurzes Gespräch über den Song.',
      links: ['lyrics'],
    },
  ],
  networkingLabel: 'Nach dem Treffen',
  networking: {
    minutes: 20,
    title: 'Networking',
    text: 'Ungezwungene Gespräche auf Englisch nach dem Treffen und Kennenlernen der anderen Teilnehmenden.',
    links: [],
  },
  mailSubject: 'Anmeldung: Avalon Englischclub',
  mailBody: 'Hallo,\n\nich möchte mich für den Avalon Englischclub anmelden.\n\nMein Name:\nMein Englischniveau:\n\nDanke!',
  banner: { cta: 'Details / Anmelden' },
}

export const clubCopy: Record<Lang, ClubCopy> = { hu, en, de }
