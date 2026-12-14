import { categories } from '../data/categories'
import CategoryTile from '../components/CategoryTile'
import PageHeading from '../components/PageHeading'
import { localizeCategory, useLanguage } from '../lib/i18n'
import { scenarioPhotos } from '../assets/scenarioPhotos'
import { christmasSecretOn, christmasSecretPath } from '../data/christmasSecret'

/** The club tile uses the networking photo (the club's own conversations are people meeting and talking). */
const clubTilePhoto = scenarioPhotos['networking-conference-coffee']

export default function CategoryGridPage() {
  const { lang, t } = useLanguage()
  const showBell = christmasSecretOn()

  return (
    <div className="space-y-6">
      <PageHeading title={t('crumbConversational')} subtitle={t('pickCategory')} />

      <div className="grid gap-6 grid-cols-2 sm:grid-cols-3">
        {categories.map((c) => (
          <CategoryTile
            key={c.id}
            title={localizeCategory(lang, c)}
            photo={c.tilePhoto}
            to={c.status === 'active' ? `/conversational-english/${c.id}` : `/coming-soon/${c.id}`}
            bell={showBell && c.id === christmasSecretPath.categoryId}
          />
        ))}
        {/* The conversations written for club events (published ones), last. */}
        <CategoryTile title={t('clubSituations')} photo={clubTilePhoto} to="/conversational-english/club" />
      </div>
    </div>
  )
}
