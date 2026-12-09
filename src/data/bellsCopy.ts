import type { Lang } from '../lib/i18n'
import type { PartGroupId, PartId, SectionId, VerseId } from '../lib/bells/score'

/** Interface text of the secret Carol of the Bells jam (bell on the top bar → /bells). */
export interface BellsCopy {
  bellLabel: string
  codeTitle: string
  codeIntro: string
  codePlaceholder: string
  codeOpen: string
  codeChecking: string
  codeWrong: string
  codeError: string
  cancel: string
  title: string
  composer: string
  enterIntro: string
  yourName: string
  enter: string
  start: string
  again: string
  playing: string
  waiting: string
  pickPart: string
  tapHint: string
  tapPad: (part: string) => string
  hearEveryone: string
  onlyMe: string
  modeLabel: string
  inRoom: (n: number) => string
  you: string
  noPart: string
  changeCode: string
  noAudio: string
  connecting: string
  parts: Record<PartId, string>
  groups: Record<PartGroupId, string>
  sections: Record<SectionId, string>
  verses: Record<VerseId, string>
  /** Under the watch: the song's full length. */
  songLength: string
  /** The song menu. */
  songMenu: string
  /** The built-in carol in the menu: "Carol of the Bells · …". */
  builtinVersion: string
  /** After a video song's name in the menu. */
  videoTag: string
  /** Under the menu while a song plays. */
  songLocked: string
  /** When the browser blocked the video from starting on its own. */
  joinVideo: string
  videoError: string
}

export const bellsCopy: Record<Lang, BellsCopy> = {
  hu: {
    bellLabel: 'Titkos meglepetés',
    codeTitle: 'Van kódod?',
    codeIntro: 'Írd be a kódot, amit a klubban kaptál.',
    codePlaceholder: 'BELLS-XXXXX',
    codeOpen: 'Megnyitás',
    codeChecking: 'Ellenőrzés…',
    codeWrong: 'Ez a kód nem működik. Nézd meg újra, vagy kérj újat.',
    codeError: 'Most nem sikerült ellenőrizni. Próbáld újra.',
    cancel: 'Mégse',
    title: 'Carol of the Bells',
    composer: 'Scsedrik · Mikola Leontovics',
    enterIntro: 'Közös zenélés: valaki elindítja a dalt, a többiek hangszert vagy kórust választanak, és folyamatos koppintással szólaltatják meg. A kórusok szöveg nélkül énekelnek.',
    yourName: 'A neved a teremben',
    enter: 'Belépés a terembe',
    start: 'Indítás',
    again: 'Újra',
    playing: 'Szól a dal',
    waiting: 'Bárki elindíthatja a dalt.',
    pickPart: 'Válassz hangszert',
    tapHint: 'Koppints folyamatosan (vagy nyomd a szóközt) – amíg koppintasz, szól a hangszered.',
    tapPad: (part) => `Koppints: ${part}`,
    hearEveryone: 'Mindenkit hallok',
    onlyMe: 'Csak magamat',
    modeLabel: 'Hallgatás',
    inRoom: (n) => `${n} fő a teremben`,
    you: 'te',
    noPart: 'hallgat',
    changeCode: 'Másik kód',
    noAudio: 'Ez a böngésző nem tud hangot lejátszani.',
    connecting: 'Kapcsolódás…',
    parts: {
      chimes: 'Templomi harangok', handbells: 'Kézicsengők', celesta: 'Cseleszta', glock: 'Harangjáték', sleigh: 'Szánkócsengő', triangle: 'Triangulum',
      choirMale: 'Férfikar', choirFemale: 'Női kar', choirChildren: 'Gyermekkar',
      violin: 'Hegedűk', cello: 'Csellók', strings: 'Vonószenekar', bass: 'Nagybőgő', harp: 'Hárfa',
      flute: 'Fuvola', oboe: 'Oboa', clarinet: 'Klarinét', horn: 'Kürt', trumpet: 'Trombita', tuba: 'Tuba',
      piano: 'Zongora', organ: 'Orgona', timpani: 'Üstdob', snare: 'Pergődob',
    },
    groups: { bells: 'Harangok', choirs: 'Kórusok', strings: 'Vonósok és hárfa', winds: 'Fúvósok', keys: 'Billentyűk és dobok' },
    sections: { call: 'Harangszó', dingdong: 'Ding-dong', echo: 'Visszhang', rising: 'Emelkedés', peak: 'Csúcspont', merry: 'Boldog karácsonyt', farewell: 'Távolodó harangok', coda: 'Lecsengés' },
    verses: { verse1: '1. versszak', verse2: '2. versszak', ending: 'Befejezés' },
    songLength: 'a dal hossza',
    songMenu: 'Dal',
    builtinVersion: 'Avalon harangjáték',
    videoTag: 'videó',
    songLocked: 'A dal végén választhattok másikat.',
    joinVideo: 'Kattints ide, hogy te is halld a dalt',
    videoError: 'Ezt a videót most nem lehet itt lejátszani.',
  },
  en: {
    bellLabel: 'Secret surprise',
    codeTitle: 'Got a code?',
    codeIntro: 'Type the code you were given at the club.',
    codePlaceholder: 'BELLS-XXXXX',
    codeOpen: 'Open',
    codeChecking: 'Checking…',
    codeWrong: "That code doesn't work. Check it, or ask for a new one.",
    codeError: "Couldn't check the code right now. Try again.",
    cancel: 'Cancel',
    title: 'Carol of the Bells',
    composer: 'Shchedryk · Mykola Leontovych',
    enterIntro: 'Play together: anyone starts the song, everyone picks an instrument or a choir and keeps tapping to bring it in. The choirs sing without words.',
    yourName: 'Your name in the room',
    enter: 'Enter the room',
    start: 'Start',
    again: 'Play again',
    playing: 'Playing',
    waiting: 'Anyone can start the song.',
    pickPart: 'Pick an instrument',
    tapHint: 'Keep tapping (or press the space bar) – your instrument plays while you tap.',
    tapPad: (part) => `Tap: ${part}`,
    hearEveryone: 'Hear everyone',
    onlyMe: 'Only me',
    modeLabel: 'Listening',
    inRoom: (n) => `${n} in the room`,
    you: 'you',
    noPart: 'listening',
    changeCode: 'Use another code',
    noAudio: "This browser can't play sound.",
    connecting: 'Connecting…',
    parts: {
      chimes: 'Church bells', handbells: 'Handbells', celesta: 'Celesta', glock: 'Glockenspiel', sleigh: 'Sleigh bells', triangle: 'Triangle',
      choirMale: "Men's choir", choirFemale: "Women's choir", choirChildren: "Children's choir",
      violin: 'Violins', cello: 'Cellos', strings: 'String section', bass: 'Double bass', harp: 'Harp',
      flute: 'Flute', oboe: 'Oboe', clarinet: 'Clarinet', horn: 'French horn', trumpet: 'Trumpet', tuba: 'Tuba',
      piano: 'Piano', organ: 'Organ', timpani: 'Timpani', snare: 'Snare drum',
    },
    groups: { bells: 'Bells', choirs: 'Choirs', strings: 'Strings and harp', winds: 'Wind and brass', keys: 'Keys and drums' },
    sections: { call: 'Bell call', dingdong: 'Ding-dong', echo: 'Echo', rising: 'Rising', peak: 'Peak', merry: 'Merry Christmas', farewell: 'Fading bells', coda: 'Ending' },
    verses: { verse1: 'Verse 1', verse2: 'Verse 2', ending: 'Ending' },
    songLength: 'song length',
    songMenu: 'Song',
    builtinVersion: 'Avalon bells',
    videoTag: 'video',
    songLocked: 'You can pick another song when this one ends.',
    joinVideo: 'Click here to hear the song too',
    videoError: "This video can't be played here right now.",
  },
  de: {
    bellLabel: 'Geheime Überraschung',
    codeTitle: 'Hast du einen Code?',
    codeIntro: 'Gib den Code ein, den du im Club bekommen hast.',
    codePlaceholder: 'BELLS-XXXXX',
    codeOpen: 'Öffnen',
    codeChecking: 'Wird geprüft…',
    codeWrong: 'Dieser Code funktioniert nicht. Prüfe ihn oder frag nach einem neuen.',
    codeError: 'Der Code konnte gerade nicht geprüft werden. Versuch es noch einmal.',
    cancel: 'Abbrechen',
    title: 'Carol of the Bells',
    composer: 'Schtschedryk · Mykola Leontowytsch',
    enterIntro: 'Gemeinsam musizieren: Jemand startet das Lied, alle wählen ein Instrument oder einen Chor und lassen es durch ständiges Tippen erklingen. Die Chöre singen ohne Worte.',
    yourName: 'Dein Name im Raum',
    enter: 'Raum betreten',
    start: 'Starten',
    again: 'Noch einmal',
    playing: 'Läuft',
    waiting: 'Jeder kann das Lied starten.',
    pickPart: 'Wähle ein Instrument',
    tapHint: 'Tippe immer weiter (oder drück die Leertaste) – dein Instrument spielt, solange du tippst.',
    tapPad: (part) => `Tippen: ${part}`,
    hearEveryone: 'Alle hören',
    onlyMe: 'Nur mich',
    modeLabel: 'Hören',
    inRoom: (n) => `${n} im Raum`,
    you: 'du',
    noPart: 'hört zu',
    changeCode: 'Anderen Code nutzen',
    noAudio: 'Dieser Browser kann keinen Ton abspielen.',
    connecting: 'Verbinden…',
    parts: {
      chimes: 'Kirchenglocken', handbells: 'Handglocken', celesta: 'Celesta', glock: 'Glockenspiel', sleigh: 'Schlittenglocken', triangle: 'Triangel',
      choirMale: 'Männerchor', choirFemale: 'Frauenchor', choirChildren: 'Kinderchor',
      violin: 'Violinen', cello: 'Celli', strings: 'Streichorchester', bass: 'Kontrabass', harp: 'Harfe',
      flute: 'Flöte', oboe: 'Oboe', clarinet: 'Klarinette', horn: 'Horn', trumpet: 'Trompete', tuba: 'Tuba',
      piano: 'Klavier', organ: 'Orgel', timpani: 'Pauken', snare: 'Kleine Trommel',
    },
    groups: { bells: 'Glocken', choirs: 'Chöre', strings: 'Streicher und Harfe', winds: 'Bläser', keys: 'Tasten und Trommeln' },
    sections: { call: 'Glockenruf', dingdong: 'Ding-dong', echo: 'Echo', rising: 'Anstieg', peak: 'Höhepunkt', merry: 'Frohe Weihnachten', farewell: 'Ferne Glocken', coda: 'Ausklang' },
    verses: { verse1: 'Strophe 1', verse2: 'Strophe 2', ending: 'Schluss' },
    songLength: 'Länge des Lieds',
    songMenu: 'Lied',
    builtinVersion: 'Avalon-Glocken',
    videoTag: 'Video',
    songLocked: 'Wenn das Lied zu Ende ist, könnt ihr ein anderes wählen.',
    joinVideo: 'Hier klicken, damit du das Lied auch hörst',
    videoError: 'Dieses Video kann hier gerade nicht abgespielt werden.',
  },
}
