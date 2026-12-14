import { getCategoryForScenario } from './categories'
import { getParentGroup } from './features'

/** The Conversational English scenario in which an elf tells the code for the secret bells jam. */
export const CHRISTMAS_SECRET_SCENARIO_ID = 'christmas-secret-surprise'

/** The bells on the tiles that lead to it come off at midnight on 1 January 2027 (local time). */
export const CHRISTMAS_SECRET_ENDS = new Date(2027, 0, 1)

export function christmasSecretOn(now: Date = new Date()): boolean {
  return now < CHRISTMAS_SECRET_ENDS
}

const where = getCategoryForScenario(CHRISTMAS_SECRET_SCENARIO_ID)

/**
 * Every tile on the way to the scenario: the Conversational English tile and the group tile
 * that holds it, then its category, subcategory and the scenario card itself.
 */
export const christmasSecretPath = {
  featureIds: ['conversational-english', getParentGroup('conversational-english')?.id].filter(
    (id): id is string => !!id,
  ),
  categoryId: where?.category.id,
  subcategoryId: where?.subcategory.id,
  scenarioId: CHRISTMAS_SECRET_SCENARIO_ID,
}
