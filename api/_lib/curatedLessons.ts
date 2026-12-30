// Grammar Coach board lessons written by hand, told in pictures instead of rules and tables.
// No model and no cache: the same lesson for everyone, in the three explanation languages.
import type {
  CountedLabel,
  CountedObject,
  CountedPicturesWidget,
  ExampleSentenceWidget,
  ExplainLanguage,
  GrammarLesson,
  GrammarSegment,
  LessonLanguage,
  PointingCell,
} from '../../src/lib/types.js'

/** "*This* is an apple." → tokens, the starred word highlighted. */
function tokens(sentence: string): ExampleSentenceWidget['tokens'] {
  return sentence
    .split('*')
    .map((text, i) => ({ text: text.trim(), highlighted: i % 2 === 1 }))
    .filter((token) => token.text)
}

const cell = (object: PointingCell['object'], far: boolean, many: boolean, sentence: string): PointingCell => ({
  object,
  far,
  many,
  tokens: tokens(sentence),
})

const APPLES = [
  cell('apple', false, false, '*This* is an apple.'),
  cell('apple', true, false, '*That* is an apple.'),
  cell('apple', false, true, '*These* are apples.'),
  cell('apple', true, true, '*Those* are apples.'),
]

const MIXED = [
  cell('book', false, false, '*This* is a book.'),
  cell('star', true, false, '*That* is a star.'),
  cell('cookie', false, true, '*These* are cookies.'),
  cell('balloon', true, true, '*Those* are balloons.'),
]

const ADVANCED: Record<ExplainLanguage, string> = { hu: 'Haladó', en: 'Advanced', de: 'Für Fortgeschrittene' }

/** What is said: the four apple pictures, the four mixed ones, this year, 20 years ago. */
const DEMONSTRATIVE_NARRATION: Record<ExplainLanguage, string[]> = {
  hu: [
    'Nézd, itt egy alma! Közel van hozzám, és csak egy van. Ilyenkor azt mondjuk: <en>This is an apple.</en>',
    'Most az alma messze van, ezért rámutatok. Csak egy van. Azt mondjuk: <en>That is an apple.</en>',
    'Itt több alma van, és mind közel van hozzám. Azt mondjuk: <en>These are apples.</en>',
    'Ott is több alma van, de azok messze vannak. Azt mondjuk: <en>Those are apples.</en>',
    'Nézzük más dolgokkal is! Közel van, és csak egy van: <en>This is a book.</en> Messze van, és csak egy van: <en>That is a star.</en> Közel vannak, és több van: <en>These are cookies.</en> Messze vannak, és több van: <en>Those are balloons.</en>',
    'Az idő is lehet közel vagy messze. Az idei év itt van, közel. December végén ezt mondhatjuk róla: <en>This was a very good year.</en> Vagyis: ez egy nagyon jó év volt.',
    'Most menjünk vissza húsz évet! Azok az évek már messze vannak, és több van belőlük. Azt mondjuk: <en>Those were the best years of my life.</en> Vagyis: azok voltak életem legszebb évei.',
  ],
  en: [
    'Look, an apple! It is near me, and there is only one. We say: This is an apple.',
    'Now the apple is far away, so I point at it. There is only one. We say: That is an apple.',
    'Here are more apples, and they are all near me. We say: These are apples.',
    'There are more apples over there too, but they are far away. We say: Those are apples.',
    'Let us look at some other things. Near, and only one: This is a book. Far, and only one: That is a star. Near, and more than one: These are cookies. Far, and more than one: Those are balloons.',
    'Time can be near or far too. This year is here, near us. At the end of December we can say: This was a very good year.',
    'Now let us go back twenty years! Those years are far away now, and there are many of them. We say: Those were the best years of my life.',
  ],
  de: [
    'Schau mal, ein Apfel! Er ist nah bei mir, und es ist nur einer. Wir sagen: <en>This is an apple.</en>',
    'Jetzt ist der Apfel weit weg, deshalb zeige ich auf ihn. Es ist nur einer. Wir sagen: <en>That is an apple.</en>',
    'Hier sind mehrere Äpfel, und alle sind nah bei mir. Wir sagen: <en>These are apples.</en>',
    'Dort sind auch mehrere Äpfel, aber sie sind weit weg. Wir sagen: <en>Those are apples.</en>',
    'Schauen wir uns andere Dinge an! Nah, und nur eins: <en>This is a book.</en> Weit weg, und nur eins: <en>That is a star.</en> Nah, und mehrere: <en>These are cookies.</en> Weit weg, und mehrere: <en>Those are balloons.</en>',
    'Auch die Zeit kann nah oder weit weg sein. Dieses Jahr ist hier, ganz nah. Ende Dezember können wir sagen: <en>This was a very good year.</en> Das heißt: Das war ein sehr gutes Jahr.',
    'Jetzt gehen wir zwanzig Jahre zurück! Diese Jahre sind schon weit weg, und es sind mehrere. Wir sagen: <en>Those were the best years of my life.</en> Das heißt: Das waren die besten Jahre meines Lebens.',
  ],
}

const DEMONSTRATIVE_PRACTICE = [
  { en: 'This is a big apple.', hu: 'Ez egy nagy alma.', de: 'Das hier ist ein großer Apfel.' },
  { en: 'That is a small star.', hu: 'Az egy kis csillag.', de: 'Das dort ist ein kleiner Stern.' },
  { en: 'These cookies are very good.', hu: 'Ezek a sütik nagyon finomak.', de: 'Diese Kekse sind sehr gut.' },
  { en: 'Those balloons are far away.', hu: 'Azok a lufik messze vannak.', de: 'Die Luftballons dort sind weit weg.' },
]

// Singular and plural nouns: things from an adult's day, first one of them, then more.

/** "Three key*s*." → pieces, the starred one highlighted. */
const pieces = (text: string): CountedLabel =>
  text
    .split('*')
    .map((part, i) => (i % 2 ? { text: part, highlighted: true } : { text: part }))
    .filter((part) => part.text)

const counted = (object: CountedObject, count: number, label: string, single?: string): CountedPicturesWidget['cells'][number] => ({
  object,
  count,
  label: pieces(label),
  ...(single ? { single: pieces(single) } : {}),
})

const PLURAL_CELLS: CountedPicturesWidget['cells'][] = [
  [counted('key', 1, 'One key')],
  [counted('key', 3, 'Three key*s*')],
  [counted('ticket', 2, 'Two ticket*s*'), counted('email', 3, 'Three email*s*'), counted('book', 4, 'Four book*s*'), counted('bill', 5, 'Five bill*s*')],
  [counted('watch', 2, 'two watch*es*', 'One watch'), counted('city', 2, 'two cit*ies*', 'One city')],
  [
    counted('man', 2, 'two *men*', 'One man'),
    counted('woman', 2, 'two *women*', 'One woman'),
    counted('child', 2, 'two *children*', 'One child'),
    counted('foot', 2, 'two *feet*', 'One foot'),
  ],
  [counted('glasses', 1, 'These are my reading *glasses*.')],
  [
    counted('shoes', 1, 'My *shoes* are new.'),
    counted('boots', 1, 'My *boots* are warm.'),
    counted('jeans', 1, 'My *jeans* are blue.'),
    counted('gloves', 1, 'My *gloves* are red.'),
  ],
]

const PLURAL_NARRATION: Record<ExplainLanguage, string[]> = {
  hu: [
    'Itt egy kulcs van. Azt mondjuk: <en>One key.</en>',
    'Most már három kulcs van. Magyarul a szám után a „kulcs” szó nem változik. Angolul többes számba kerül, és kap a végére egy <en>s</en> betűt: <en>Three keys.</en>',
    'Nézzük más szavakkal is! Két jegy: <en>Two tickets.</en> Három e-mail: <en>Three emails.</en> Négy könyv: <en>Four books.</en> Öt számla: <en>Five bills.</en>',
    'Néha egy kicsit több változik a szó végén. Egy óra, két óra: <en>One watch, two watches.</en> Egy város, két város: <en>One city, two cities.</en>',
    'Néhány szónak rendhagyó többes száma van. Ezeket érdemes megjegyezni. Férfi: <en>One man, two men.</en> Nő: <en>One woman, two women.</en> Gyerek: <en>One child, two children.</en> Lábfej: <en>One foot, two feet.</en>',
    'Ez csak egy olvasószemüveg, de két lencséje van. Angolul ezért mindig többes számban beszélünk róla: <en>These are my reading glasses.</en> Vagyis: ez az olvasószemüvegem.',
    'Ugyanez igaz sok ruhára és lábbelire: ami párban van, vagy két szára van, az angolul többes szám. Magyarul egyes számot mondunk. Új a cipőm: <en>My shoes are new.</en> Meleg a csizmám: <en>My boots are warm.</en> Kék a farmerom: <en>My jeans are blue.</en> Piros a kesztyűm: <en>My gloves are red.</en>',
  ],
  en: [
    'Here is one key. We say: One key.',
    'Now there are three keys. We need the plural, so the word gets an s at the end: Three keys.',
    'Let us look at some other words. Two tickets. Three emails. Four books. Five bills.',
    'Sometimes the end of the word changes a little more. One watch, two watches. One city, two cities.',
    'A few words have an irregular plural. It is a good idea to learn these. One man, two men. One woman, two women. One child, two children. One foot, two feet.',
    'This is only one thing, but it has two lenses. So in English it is always plural: These are my reading glasses.',
    'It is the same with a lot of clothes and footwear. When something comes in a pair, or has two legs, we use the plural. My shoes are new. My boots are warm. My jeans are blue. My gloves are red.',
  ],
  de: [
    'Hier ist ein Schlüssel. Wir sagen: <en>One key.</en>',
    'Jetzt sind es drei Schlüssel. Im Plural bekommt das englische Wort am Ende ein <en>s</en>: <en>Three keys.</en>',
    'Schauen wir uns andere Wörter an! Zwei Tickets: <en>Two tickets.</en> Drei E-Mails: <en>Three emails.</en> Vier Bücher: <en>Four books.</en> Fünf Rechnungen: <en>Five bills.</en>',
    'Manchmal ändert sich am Ende des Wortes etwas mehr. Eine Uhr, zwei Uhren: <en>One watch, two watches.</en> Eine Stadt, zwei Städte: <en>One city, two cities.</en>',
    'Einige Wörter haben einen unregelmäßigen Plural. Diese merkt man sich am besten. Mann: <en>One man, two men.</en> Frau: <en>One woman, two women.</en> Kind: <en>One child, two children.</en> Fuß: <en>One foot, two feet.</en>',
    'Das ist nur eine Lesebrille, aber sie hat zwei Gläser. Im Englischen steht sie deshalb immer im Plural: <en>These are my reading glasses.</en> Das heißt: Das ist meine Lesebrille.',
    'Genauso ist es bei vielen Kleidungsstücken und Schuhen: Was ein Paar ist oder zwei Beine hat, steht im Englischen im Plural. Meine Schuhe sind neu: <en>My shoes are new.</en> Meine Stiefel sind warm: <en>My boots are warm.</en> Meine Jeans ist blau: <en>My jeans are blue.</en> Meine Handschuhe sind rot: <en>My gloves are red.</en>',
  ],
}

const PLURAL_PRACTICE = [
  { en: 'My keys are in the car.', hu: 'A kulcsaim az autóban vannak.', de: 'Meine Schlüssel sind im Auto.' },
  { en: 'Three emails are from my boss.', hu: 'Három e-mail a főnökömtől jött.', de: 'Drei E-Mails sind von meinem Chef.' },
  { en: 'These two cities are beautiful.', hu: 'Ez a két város gyönyörű.', de: 'Diese zwei Städte sind wunderschön.' },
  { en: 'The children are at home today.', hu: 'A gyerekek ma otthon vannak.', de: 'Die Kinder sind heute zu Hause.' },
]

/** The hand-written board lesson for a grammar point, or null when its lesson is generated. */
export function curatedLesson(itemId: string, lang: LessonLanguage, explain: ExplainLanguage): GrammarLesson | null {
  if (itemId === 'a1-demonstratives') return demonstrativesLesson(lang, explain)
  if (itemId === 'a1-plural-nouns') return pluralNounsLesson(lang, explain)
  return null
}

type Practice = { en: string; hu: string; de: string }[]
const practiceFor = (lines: Practice, lang: LessonLanguage): GrammarLesson['practice'] =>
  lines.map(({ en, ...glosses }) => (lang === 'en' ? { en } : { en, [lang]: glosses[lang] }))

function pluralNounsLesson(lang: LessonLanguage, explain: ExplainLanguage): GrammarLesson {
  return {
    segments: PLURAL_CELLS.map((cells, i) => ({
      widget: { type: 'counted-pictures', cells, ...(i >= PLURAL_CELLS.length - 2 ? { tag: ADVANCED[explain] } : {}) },
      narration: PLURAL_NARRATION[explain][i],
    })),
    practice: practiceFor(PLURAL_PRACTICE, lang),
  }
}

function demonstrativesLesson(lang: LessonLanguage, explain: ExplainLanguage): GrammarLesson {
  const widgets: GrammarSegment['widget'][] = [
    ...APPLES.map((_, active) => ({ type: 'pointing-grid' as const, cells: APPLES, active })),
    { type: 'pointing-grid', cells: MIXED },
    { type: 'pointing-timeline', at: 'now', tag: ADVANCED[explain], tokens: tokens('*This* was a very good year.') },
    { type: 'pointing-timeline', at: 'past', tag: ADVANCED[explain], tokens: tokens('*Those* were the best years of my life.') },
  ]
  return {
    segments: widgets.map((widget, i) => ({ widget, narration: DEMONSTRATIVE_NARRATION[explain][i] })),
    practice: practiceFor(DEMONSTRATIVE_PRACTICE, lang),
  }
}
