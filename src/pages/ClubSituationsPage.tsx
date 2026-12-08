import { useEffect, useState } from 'react'
import ScenarioCard from '../components/ScenarioCard'
import PageHeading from '../components/PageHeading'
import { listClubScenarios } from '../lib/scenarioResolver'
import { useLanguage } from '../lib/i18n'
import type { Scenario } from '../lib/types'

/**
 * Conversational English › Club situations: the conversations written for on-site club events,
 * playable once their event is published (club_conversations). Newest first.
 */
export default function ClubSituationsPage() {
  const { t } = useLanguage()
  const [list, setList] = useState<Scenario[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    listClubScenarios()
      .then((l) => alive && setList(l))
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [])

  return (
    <div className="space-y-6">
      <PageHeading title={t('clubSituations')} subtitle={t('clubSituationsIntro')} />
      {failed ? (
        <p className="text-sm text-red-600">{t('clubSituationsFailed')}</p>
      ) : list === null ? (
        <p className="text-sm text-muted-foreground">{t('loading')}</p>
      ) : list.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('clubSituationsEmpty')}</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
          {list.map((s) => (
            <ScenarioCard key={s.id} scenario={s} />
          ))}
        </div>
      )}
    </div>
  )
}
