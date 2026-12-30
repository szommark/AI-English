// Grammar Coach written practice written by hand. Where only a few words can ever be the
// answer, a model has nothing to add but dull sentences and mistakes: these lessons have a
// fixed bank instead, and every visit gets a new pick from it.
import type { ExplainLanguage, GrammarExerciseSet, GrammarGapExercise } from '../../../src/lib/types.js'

export const DEMONSTRATIVE_WORDS = ['this', 'that', 'these', 'those'] as const
type Demonstrative = (typeof DEMONSTRATIVE_WORDS)[number]

/** [context: near or far, gapped sentence: one or more] for each word. */
export type Scenes = Record<Demonstrative, [context: string, sentence: string][]>

/**
 * This, that, these, those. The learner knows only am / is / are and I, you, he… here: no
 * possessives, no other verbs, no me / him / them.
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
  trip: {
    this: [
      ['A robot is here at the hotel door.', 'Hello! Is ___ robot the manager?'],
      ['The bus is here, but it is full.', 'Oh no! Is ___ the last bus?'],
      ['The bag is here. It is very, very heavy.', 'Is ___ bag full of stones?'],
    ],
    that: [
      ['The plane is far away, up in the sky.', 'Oh no, ___ is the plane to London!'],
      ['A small blue planet is far away.', '___ planet is Earth!'],
      ['A green man is over there at the airport.', 'Is ___ man from Mars?'],
    ],
    these: [
      ['Two tickets to the Moon are here.', 'Are ___ tickets expensive?'],
      ['The keys are here. They are very big!', 'Are ___ keys for a spaceship?'],
      ['Three taxis are here, and they are pink.', 'Are ___ taxis for a princess?'],
    ],
    those: [
      ['The green lights are over there in the sky.', 'Are ___ stars or aliens?'],
      ['The tourists are over there in the fountain.', '___ tourists are very hot today!'],
      ['Two snowmen are over there on the beach.', '___ snowmen are not very happy.'],
    ],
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
  return shuffled([...all.map(([first]) => first), shuffled(all)[0][1]])
}

/** The hand-written set for a lesson, or null when its sets are generated. */
export function curatedSet(itemId: string, explain: ExplainLanguage): GrammarExerciseSet | null {
  if (itemId !== 'a1-demonstratives') return null
  const words = [...DEMONSTRATIVE_WORDS]
  const gaps = (scenes: Scenes) => pickScenes(scenes).map(({ context, sentence, answers }) => ({ context, sentence, answers }))
  return {
    sections: [
      {
        kind: 'choose',
        items: pickScenes(DEMONSTRATIVE_SCENES.party).map(({ word, context, sentence }) => ({
          context,
          sentence,
          options: words,
          answer: words.indexOf(word),
          explain: DEMONSTRATIVE_REASONS[explain][word],
        })),
      },
      { kind: 'gap', mode: 'box', words, items: gaps(DEMONSTRATIVE_SCENES.zoo) },
      { kind: 'gap', mode: 'context', words, items: gaps(DEMONSTRATIVE_SCENES.trip) },
    ],
  }
}
