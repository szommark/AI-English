// Grammar Coach written practice written by hand. Where only a few words can ever be the
// answer, a model has nothing to add but dull sentences and mistakes: these lessons have a
// fixed bank instead, and every visit gets a new pick from it.
import type { ExplainLanguage, GrammarExerciseSet, GrammarGapExercise } from '../../../src/lib/types.js'

export const DEMONSTRATIVE_WORDS = ['this', 'that', 'these', 'those'] as const
type Demonstrative = (typeof DEMONSTRATIVE_WORDS)[number]

/** [context: near or far, gapped sentence: one or more] for each word. */
export type Scenes = Record<Demonstrative, [context: string, sentence: string][]>

/**
 * This, that, these, those. In the first two tasks the learner knows only am / is / are and
 * I, you, he… here: no possessives, no other verbs, no me / him / them.
 */
export const DEMONSTRATIVE_SCENES: { party: Scenes; zoo: Scenes; trip: Scenes } = {
  party: {
    this: [
      ['The soup is here on the table. It is blue!', 'Is ___ soup a joke?'],
      ['Mmm! The pizza is here, and it is hot.', '___ is a perfect pizza!'],
      ['The birthday cake is here. It is two metres tall!', '___ cake is a monster!'],
    ],
    that: [
      ['The ice cream is over there, in the sun.', 'Oh no, ___ ice cream is soup now!'],
      ['The last sandwich is far away, on table ten.', 'Is ___ sandwich free?'],
      ['A big pink thing is over there on the table.', '___ is not a sofa. It is a cake!'],
    ],
    these: [
      ['The chips are here, but they are cold.', 'Are ___ chips from Monday?'],
      ['Ten bananas are here in the bag.', 'Yuck! ___ bananas are black!'],
      ['The cookies are here. They are very, very hard.', 'Are ___ cookies or stones?'],
    ],
    those: [
      ['The party hats are over there, on the dogs.', '___ hats are very small!'],
      ['Twelve pizzas are over there at the door.', 'Are ___ pizzas for one person?'],
      ['The balloons are far away, up in the sky.', 'Bye-bye! ___ balloons are free now.'],
    ],
  },
  zoo: {
    this: [
      ['A penguin is here at the bus stop.', 'Is ___ penguin lost?'],
      ['The cat is here on the laptop. It is happy.', '___ cat is the boss.'],
      ['A very small animal is here in the bag.', 'Is ___ a dog or a mouse?'],
    ],
    that: [
      ['The elephant is over there, behind a very small tree.', '___ elephant is not invisible!'],
      ['A long green thing is over there in the water.', 'Is ___ a crocodile?'],
      ['The parrot is far away, but it is very loud.', '___ parrot is an opera singer!'],
    ],
    these: [
      ['Two monkeys are here with twenty bananas.', '___ monkeys are very happy!'],
      ['Six ducks are here in the bathroom.', 'Are ___ ducks clean now?'],
      ['The lions are here, and the door is open!', 'Are ___ lions hungry?'],
    ],
    those: [
      ['The giraffes are over there, behind the house.', 'Wow, ___ giraffes are tall!'],
      ['Two bears are far away, in a yellow car.', 'Are ___ bears taxi drivers?'],
      ['Ten penguins are over there in the restaurant.', 'Are ___ penguins the waiters?'],
    ],
  },
  // The teacher's own sentences, always all five. They go beyond the grammar so far on purpose.
  trip: {
    this: [["– I can't find my bag. – Here you are!", 'I think ___ is your bag!']],
    that: [
      ["– There's a plane in the sky.", '– ___ is the plane to London.'],
      ['There is a very shiny star in the sky.', '___ star is Venus.'],
    ],
    these: [["I've got two tickets to the Moon with me.", '___ tickets are expensive!']],
    those: [['There are two snowmen over there in the park.', 'Brr! ___ snowmen are happy, but I am cold!']],
  },
}

/**
 * The advanced part of the lesson: near and far in time. Only one of the fifteen items is
 * about it, the last one of the first task, where the options and the reason help.
 */
export const DEMONSTRATIVE_TIME_SCENES: { word: Exclude<Demonstrative, 'these'>; context: string; sentence: string }[] = [
  { word: 'this', context: 'It is December now, and I am very happy.', sentence: '___ is a very good year!' },
  { word: 'that', context: 'We were in Rome for a week, 20 years ago.', sentence: '___ was a perfect week!' },
  { word: 'those', context: 'I was at school 20 years ago.', sentence: '___ were the best years of my life!' },
  { word: 'those', context: 'I was a child 30 years ago.', sentence: '___ were happy years!' },
]

const TIME_REASONS: Record<ExplainLanguage, Record<Exclude<Demonstrative, 'these'>, string>> = {
  hu: {
    this: 'Most van, tehát időben közel, és csak egy évről beszélünk: this.',
    that: 'Régen volt, tehát időben messze, és csak egy hétről beszélünk: that.',
    those: 'Régen volt, tehát időben messze, és több évről beszélünk: those.',
  },
  en: {
    this: 'It is now, so it is near in time, and it is only one year: this.',
    that: 'It was long ago, so it is far in time, and it is only one week: that.',
    those: 'It was long ago, so it is far in time, and it is more than one year: those.',
  },
  de: {
    this: 'Es ist jetzt, also zeitlich nah, und es ist nur ein Jahr: this.',
    that: 'Es ist lange her, also zeitlich weit weg, und es ist nur eine Woche: that.',
    those: 'Es ist lange her, also zeitlich weit weg, und es sind mehrere Jahre: those.',
  },
}

const DEMONSTRATIVE_REASONS: Record<ExplainLanguage, Record<Demonstrative, string>> = {
  hu: {
    this: 'Közel van, és csak egy van belőle: this.',
    that: 'Távol van, és csak egy van belőle: that.',
    these: 'Közel vannak, és több van belőlük: these.',
    those: 'Távol vannak, és több van belőlük: those.',
  },
  en: {
    this: 'It is near, and there is only one: this.',
    that: 'It is far, and there is only one: that.',
    these: 'They are near, and there is more than one: these.',
    those: 'They are far, and there is more than one: those.',
  },
  de: {
    this: 'Es ist nah, und es ist nur eins: this.',
    that: 'Es ist weit weg, und es ist nur eins: that.',
    these: 'Sie sind nah, und es sind mehrere: these.',
    those: 'Sie sind weit weg, und es sind mehrere: those.',
  },
}

function shuffled<T>(items: readonly T[]): T[] {
  const list = [...items]
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}

/** Five scenes: one for each word and one more, in random order. */
function pickScenes(scenes: Scenes): (GrammarGapExercise & { word: Demonstrative; context: string })[] {
  const all = DEMONSTRATIVE_WORDS.map((word) => shuffled(scenes[word]).map(([context, sentence]) => ({ word, context, sentence, answers: [word] })))
  return shuffled([...all.map(([first]) => first), shuffled(all.flatMap(([, ...spare]) => spare))[0]])
}

interface PluralChoice {
  sentence: string
  options: [one: string, more: string]
  answer: 0 | 1
  explain: Record<ExplainLanguage, string>
}

/** Singular and plural nouns: each choice with its reason. */
const PLURAL_CHOICES: PluralChoice[] = [
  {
    sentence: 'It is Sunday, and three ___ are from my boss!',
    options: ['email', 'emails'],
    answer: 1,
    explain: { hu: 'Három van, ezért többes szám: emails.', en: 'There are three, so it is plural: emails.', de: 'Es sind drei, also Plural: emails.' },
  },
  {
    sentence: 'It is ten at night. One ___ is enough!',
    options: ['coffee', 'coffees'],
    answer: 0,
    explain: { hu: 'Csak egy van: one coffee.', en: 'There is only one: one coffee.', de: 'Es ist nur einer: one coffee.' },
  },
  {
    sentence: 'Oh no, my ___ are in the car!',
    options: ['key', 'keys'],
    answer: 1,
    explain: { hu: 'Az are mutatja, hogy több van: keys.', en: 'The word are shows that there is more than one: keys.', de: 'Das Wort are zeigt, dass es mehrere sind: keys.' },
  },
  {
    sentence: 'The ___ is small, but the view is perfect.',
    options: ['hotel', 'hotels'],
    answer: 0,
    explain: { hu: 'Az is mutatja, hogy csak egy van: hotel.', en: 'The word is shows that there is only one: hotel.', de: 'Das Wort is zeigt, dass es nur eins ist: hotel.' },
  },
]

/** The advanced part, things that come in twos: one of these closes the first task. */
export const PLURAL_PAIRS: PluralChoice[] = [
  {
    sentence: 'My favourite ___ are too small after Christmas!',
    options: ['jean', 'jeans'],
    answer: 1,
    explain: {
      hu: 'A farmernak két szára van, ezért angolul mindig többes szám: jeans.',
      en: 'They have two legs, so the word is always plural: jeans.',
      de: 'Eine Jeans hat zwei Beine, deshalb steht das Wort immer im Plural: jeans.',
    },
  },
  {
    sentence: 'My new ___ are beautiful, but my feet are not happy!',
    options: ['shoe', 'shoes'],
    answer: 1,
    explain: {
      hu: 'Egy pár cipő két darab, ezért angolul többes szám: shoes.',
      en: 'A pair is two, so it is plural: shoes.',
      de: 'Ein Paar sind zwei, also Plural: shoes.',
    },
  },
  {
    sentence: 'It is cold, and my ___ are at home!',
    options: ['glove', 'gloves'],
    answer: 1,
    explain: {
      hu: 'Egy pár kesztyű két darab, ezért angolul többes szám: gloves.',
      en: 'A pair is two, so it is plural: gloves.',
      de: 'Ein Paar sind zwei, also Plural: gloves.',
    },
  },
  {
    sentence: 'My reading ___ are on my head!',
    options: ['glass', 'glasses'],
    answer: 1,
    explain: {
      hu: 'Egy szemüvegnek két lencséje van, ezért angolul mindig többes szám: glasses.',
      en: 'They have two lenses, so the word is always plural: glasses.',
      de: 'Eine Brille hat zwei Gläser, deshalb steht das Wort immer im Plural: glasses.',
    },
  },
]

/** Drag: one place for each word. */
const PLURAL_BOX: GrammarGapExercise[] = [
  { sentence: 'Vienna and Rome are beautiful ___.', answers: ['cities'] },
  { sentence: 'My two ___ are gold and very expensive.', answers: ['watches'] },
  { sentence: 'My two ___ are cold in these wet shoes.', answers: ['feet'] },
  { sentence: 'Mrs Kiss and Mrs Nagy are very busy ___.', answers: ['women'] },
  { sentence: 'My son is eight and my daughter is ten. They are ___.', answers: ['children'] },
]

const PLURAL_CUES: GrammarGapExercise[] = [
  { sentence: 'Five ___ are in this suitcase, and it is only a weekend!', cue: 'shirt', answers: ['shirts'] },
  { sentence: 'Two ___ are in my calendar for nine o\'clock. Help!', cue: 'meeting', answers: ['meetings'] },
  { sentence: 'Two ___ are late, and I am cold.', cue: 'bus', answers: ['buses'] },
  { sentence: 'Three ___ are at the bar, and one is my husband.', cue: 'man', answers: ['men'] },
  { sentence: 'One ___ is red, and two are white.', cue: 'bottle', answers: ['bottle'] },
]

function pluralNounsSet(explain: ExplainLanguage): GrammarExerciseSet {
  const advanced = shuffled(PLURAL_PAIRS)[0]
  return {
    sections: [
      {
        kind: 'choose',
        items: [...shuffled(PLURAL_CHOICES), advanced].map((item) => ({ ...item, explain: item.explain[explain] })),
      },
      { kind: 'gap', mode: 'box', items: shuffled(PLURAL_BOX) },
      { kind: 'gap', mode: 'cue', items: shuffled(PLURAL_CUES) },
    ],
  }
}

/** The hand-written set for a lesson, or null when its sets are generated. */
export function curatedSet(itemId: string, explain: ExplainLanguage): GrammarExerciseSet | null {
  if (itemId === 'a1-plural-nouns') return pluralNounsSet(explain)
  if (itemId !== 'a1-demonstratives') return null
  const words = [...DEMONSTRATIVE_WORDS]
  const time = shuffled(DEMONSTRATIVE_TIME_SCENES)[0]
  // One scene for each word, then the one about time.
  const party = shuffled(DEMONSTRATIVE_WORDS.map((word) => ({ word, scene: shuffled(DEMONSTRATIVE_SCENES.party[word])[0] })))
  const gaps = (scenes: Scenes) => pickScenes(scenes).map(({ context, sentence, answers }) => ({ context, sentence, answers }))
  return {
    sections: [
      {
        kind: 'choose',
        items: [
          ...party.map(({ word, scene: [context, sentence] }) => ({
            context,
            sentence,
            options: words,
            answer: words.indexOf(word),
            explain: DEMONSTRATIVE_REASONS[explain][word],
          })),
          {
            context: time.context,
            sentence: time.sentence,
            options: words,
            answer: words.indexOf(time.word),
            explain: TIME_REASONS[explain][time.word],
          },
        ],
      },
      { kind: 'gap', mode: 'box', words, items: gaps(DEMONSTRATIVE_SCENES.zoo) },
      { kind: 'gap', mode: 'context', words, items: gaps(DEMONSTRATIVE_SCENES.trip) },
    ],
  }
}
