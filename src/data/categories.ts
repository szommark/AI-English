import type { FeatureStatus } from './features'
import { scenarioPhotos } from '../assets/scenarioPhotos'

export interface Subcategory {
  id: string
  title: string
  titleHu: string
  /** Falls back to <PlaceholderTileArt /> when omitted. */
  tilePhoto?: string
  scenarioIds: string[]
}

export interface Category {
  id: string
  title: string
  titleHu: string
  tilePhoto?: string
  status: FeatureStatus
  subcategories: Subcategory[]
}

// `titleHu` copy below was machine-drafted and has not yet been reviewed by a native
// speaker — same disclaimer already at the top of scenarios.ts.
export const categories: Category[] = [
  {
    id: 'holiday-english',
    title: 'Holiday English',
    titleHu: 'Nyaralási angol',
    tilePhoto: scenarioPhotos['airport-checkin'],
    status: 'active',
    subcategories: [
      { id: 'christmas-market', title: 'Christmas Market', titleHu: 'Karácsonyi vásár', tilePhoto: scenarioPhotos['christmas-market-mulled-wine'], scenarioIds: ['christmas-secret-surprise', 'christmas-market-mulled-wine', 'christmas-market-handmade-gift', 'christmas-market-local-chat'] },
      { id: 'restaurant', title: 'Restaurant', titleHu: 'Étterem', tilePhoto: scenarioPhotos['restaurant-order'], scenarioIds: ['restaurant-order', 'restaurant-booking', 'restaurant-food-problem', 'restaurant-recommendations', 'restaurant-split-bill', 'restaurant-delivery-problem'] },
      { id: 'hotel', title: 'Hotel', titleHu: 'Szálloda', tilePhoto: scenarioPhotos['hotel-checkin'], scenarioIds: ['hotel-checkin'] },
      { id: 'airport', title: 'Airport', titleHu: 'Repülőtér', tilePhoto: scenarioPhotos['airport-checkin'], scenarioIds: ['airport-checkin'] },
      { id: 'street', title: 'In the Street', titleHu: 'Az utcán', tilePhoto: scenarioPhotos['asking-directions'], scenarioIds: ['asking-directions'] },
    ],
  },
  {
    id: 'daily-errands',
    title: 'Daily Errands & Bureaucracy',
    titleHu: 'Napi ügyintézés',
    tilePhoto: scenarioPhotos['post-office'],
    status: 'active',
    subcategories: [
      { id: 'post-office', title: 'Post Office', titleHu: 'Posta', tilePhoto: scenarioPhotos['post-office'], scenarioIds: ['post-office'] },
      { id: 'pharmacy', title: 'Pharmacy', titleHu: 'Gyógyszertár', tilePhoto: scenarioPhotos['pharmacy'], scenarioIds: ['pharmacy'] },
      { id: 'bank', title: 'Bank', titleHu: 'Bank', tilePhoto: scenarioPhotos['bank'], scenarioIds: ['bank'] },
      { id: 'government-paperwork', title: 'Government/Paperwork', titleHu: 'Hivatali ügyintézés', tilePhoto: scenarioPhotos['government-paperwork'], scenarioIds: ['government-paperwork'] },
    ],
  },
  {
    id: 'healthcare',
    title: 'Healthcare',
    titleHu: 'Egészségügy',
    tilePhoto: scenarioPhotos['doctors-visit'],
    status: 'active',
    subcategories: [
      { id: 'doctors-visit', title: "Doctor's Visit", titleHu: 'Orvosi vizit', tilePhoto: scenarioPhotos['doctors-visit'], scenarioIds: ['doctors-visit'] },
      { id: 'booking-appointment', title: 'Booking an Appointment', titleHu: 'Időpontfoglalás', tilePhoto: scenarioPhotos['booking-appointment'], scenarioIds: ['booking-appointment'] },
      { id: 'emergency-call', title: 'Emergency Call', titleHu: 'Segélyhívás', tilePhoto: scenarioPhotos['emergency-call'], scenarioIds: ['emergency-call'] },
      { id: 'urgent-care', title: 'Urgent Care', titleHu: 'Sürgősségi ellátás', tilePhoto: scenarioPhotos['urgent-care'], scenarioIds: ['urgent-care'] },
    ],
  },
  {
    id: 'housing-living',
    title: 'Housing & Living',
    titleHu: 'Lakhatás',
    tilePhoto: scenarioPhotos['apartment-viewing'],
    status: 'active',
    subcategories: [
      { id: 'apartment-viewing', title: 'Apartment Viewing', titleHu: 'Lakásnézés', tilePhoto: scenarioPhotos['apartment-viewing'], scenarioIds: ['apartment-viewing'] },
      { id: 'landlord-repairs', title: 'Landlord/Repairs', titleHu: 'Bérbeadó és javítások', tilePhoto: scenarioPhotos['landlord-repairs'], scenarioIds: ['landlord-repairs'] },
      { id: 'utilities-setup', title: 'Utilities Setup', titleHu: 'Közművek beindítása', tilePhoto: scenarioPhotos['utilities-setup'], scenarioIds: ['utilities-setup'] },
      { id: 'neighbors', title: 'Neighbors', titleHu: 'Szomszédok', tilePhoto: scenarioPhotos['neighbors'], scenarioIds: ['neighbors'] },
    ],
  },
  {
    id: 'phone-customer-service',
    title: 'Phone & Customer Service',
    titleHu: 'Telefonos ügyfélszolgálat',
    tilePhoto: scenarioPhotos['booking-cancelling'],
    status: 'active',
    subcategories: [
      { id: 'booking-cancelling', title: 'Booking/Cancelling', titleHu: 'Foglalás/Lemondás', tilePhoto: scenarioPhotos['booking-cancelling'], scenarioIds: ['booking-cancelling'] },
      { id: 'complaint-call', title: 'Complaint Call', titleHu: 'Panaszbejelentés', tilePhoto: scenarioPhotos['complaint-call'], scenarioIds: ['complaint-call'] },
      { id: 'tech-support', title: 'Tech Support', titleHu: 'Műszaki ügyfélszolgálat', tilePhoto: scenarioPhotos['tech-support'], scenarioIds: ['tech-support'] },
      { id: 'delivery-courier', title: 'Delivery/Courier', titleHu: 'Futárszolgálat', tilePhoto: scenarioPhotos['delivery-courier'], scenarioIds: ['delivery-courier'] },
    ],
  },
  {
    id: 'social-small-talk',
    title: 'Social & Small Talk',
    titleHu: 'Társasági beszélgetés',
    tilePhoto: scenarioPhotos['meeting-new-people'],
    status: 'active',
    subcategories: [
      { id: 'meeting-new-people', title: 'Meeting New People', titleHu: 'Új emberek megismerése', tilePhoto: scenarioPhotos['meeting-new-people'], scenarioIds: ['meeting-new-people'] },
      { id: 'making-plans', title: 'Making Plans', titleHu: 'Program egyeztetése', tilePhoto: scenarioPhotos['making-plans'], scenarioIds: ['making-plans'] },
      { id: 'party-chitchat', title: 'Party Chit-chat', titleHu: 'Csevegés bulikban', tilePhoto: scenarioPhotos['party-chitchat'], scenarioIds: ['party-chitchat'] },
      { id: 'weather-news', title: 'Weather/News', titleHu: 'Időjárás és hírek', tilePhoto: scenarioPhotos['weather-news'], scenarioIds: ['weather-news'] },
    ],
  },
  {
    // From the printable A/B networking role cards (src/data/roleCards.ts).
    id: 'networking',
    title: 'Networking',
    titleHu: 'Szakmai kapcsolatépítés',
    tilePhoto: scenarioPhotos['networking-conference-coffee'],
    status: 'active',
    subcategories: [
      { id: 'conference', title: 'Conference', titleHu: 'Konferencia', tilePhoto: scenarioPhotos['networking-conference-coffee'], scenarioIds: ['networking-conference-coffee'] },
      { id: 'mixer', title: 'Networking Mixer', titleHu: 'Szakmai ismerkedős est', tilePhoto: scenarioPhotos['networking-elevator-pitch'], scenarioIds: ['networking-elevator-pitch'] },
      { id: 'coffee-chat', title: 'Coffee Chat', titleHu: 'Kávézás', tilePhoto: scenarioPhotos['networking-follow-up-coffee'], scenarioIds: ['networking-follow-up-coffee'] },
    ],
  },
  {
    id: 'shopping-complaints',
    title: 'Shopping & Complaints',
    titleHu: 'Vásárlás és panaszkezelés',
    tilePhoto: scenarioPhotos['clothes-shopping'],
    status: 'active',
    subcategories: [
      { id: 'clothes-shopping', title: 'Clothes Shopping', titleHu: 'Ruhavásárlás', tilePhoto: scenarioPhotos['clothes-shopping'], scenarioIds: ['clothes-shopping'] },
      { id: 'returns', title: 'Returns', titleHu: 'Termék visszavitele', tilePhoto: scenarioPhotos['returns'], scenarioIds: ['returns'] },
      { id: 'hairdresser', title: 'Hairdresser', titleHu: 'Fodrász', tilePhoto: scenarioPhotos['hairdresser'], scenarioIds: ['hairdresser'] },
      { id: 'product-problem', title: 'Product Problem', titleHu: 'Termékhiba', tilePhoto: scenarioPhotos['product-problem'], scenarioIds: ['product-problem'] },
    ],
  },
  {
    id: 'public-transport',
    title: 'Public Transport & Transit',
    titleHu: 'Tömegközlekedés',
    tilePhoto: scenarioPhotos['asking-driver'],
    status: 'active',
    subcategories: [
      { id: 'buying-ticket', title: 'Buying a Ticket', titleHu: 'Jegyvásárlás', tilePhoto: scenarioPhotos['buying-ticket'], scenarioIds: ['buying-ticket'] },
      { id: 'asking-driver', title: 'Asking the Driver', titleHu: 'Kérdés a sofőrtől', tilePhoto: scenarioPhotos['asking-driver'], scenarioIds: ['asking-driver'] },
      { id: 'delays', title: 'Delays', titleHu: 'Késések', tilePhoto: scenarioPhotos['delays'], scenarioIds: ['delays'] },
      { id: 'taxi-rideshare', title: 'Taxi/Rideshare', titleHu: 'Taxi és applikációs fuvar', tilePhoto: scenarioPhotos['taxi-rideshare'], scenarioIds: ['taxi-rideshare'] },
    ],
  },
  {
    id: 'family-parenting',
    title: 'Family & Parenting',
    titleHu: 'Család és szülőség',
    tilePhoto: scenarioPhotos['parent-teacher-conference'],
    status: 'active',
    subcategories: [
      { id: 'parent-teacher-conference', title: 'Parent-Teacher Conference', titleHu: 'Szülői értekezlet', tilePhoto: scenarioPhotos['parent-teacher-conference'], scenarioIds: ['parent-teacher-conference'] },
      { id: 'playdates', title: 'Playdates', titleHu: 'Játszódélutánok', tilePhoto: scenarioPhotos['playdates'], scenarioIds: ['playdates'] },
      { id: 'family-gathering', title: 'Family Gathering', titleHu: 'Családi összejövetel', tilePhoto: scenarioPhotos['family-gathering'], scenarioIds: ['family-gathering'] },
      { id: 'childcare', title: 'Childcare', titleHu: 'Gyermekfelügyelet', tilePhoto: scenarioPhotos['childcare'], scenarioIds: ['childcare'] },
    ],
  },
]

export function getCategory(id: string): Category | undefined {
  return categories.find((c) => c.id === id)
}

/** Finds the category+subcategory a given scenario id lives under, if any. */
export function getCategoryForScenario(
  scenarioId: string
): { category: Category; subcategory: Subcategory } | undefined {
  for (const category of categories) {
    const subcategory = category.subcategories.find((s) => s.scenarioIds.includes(scenarioId))
    if (subcategory) return { category, subcategory }
  }
  return undefined
}
