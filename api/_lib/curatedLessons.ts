// Grammar Coach board lessons written by hand, told in pictures instead of rules and tables.
// No model and no cache: the same lesson for everyone, in the three explanation languages.
import type {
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

/** The hand-written board lesson for a grammar point, or null when its lesson is generated. */
export function curatedLesson(itemId: string, lang: LessonLanguage, explain: ExplainLanguage): GrammarLesson | null {
  if (itemId !== 'a1-demonstratives') return null
  const widgets: GrammarSegment['widget'][] = [
    ...APPLES.map((_, active) => ({ type: 'pointing-grid' as const, cells: APPLES, active })),
    { type: 'pointing-grid', cells: MIXED },
    { type: 'pointing-timeline', at: 'now', tag: ADVANCED[explain], tokens: tokens('*This* was a very good year.') },
    { type: 'pointing-timeline', at: 'past', tag: ADVANCED[explain], tokens: tokens('*Those* were the best years of my life.') },
  ]
  return {
    segments: widgets.map((widget, i) => ({ widget, narration: DEMONSTRATIVE_NARRATION[explain][i] })),
    practice: DEMONSTRATIVE_PRACTICE.map(({ en, ...glosses }) => (lang === 'en' ? { en } : { en, [lang]: glosses[lang] })),
  }
}
