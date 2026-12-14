import hotelCheckin from './hotel-checkin.jpg'
import restaurantOrder from './restaurant-order.jpg'
import askingDirections from './asking-directions.jpg'
import airportCheckin from './airport-checkin.jpg'
import postOffice from './post-office.png'
import doctorsVisit from './doctors-visit.png'
import meetingNewPeople from './meeting-new-people.png'
import apartmentViewing from './apartment-viewing.png'
import landlordRepairs from './landlord-repairs.jpg'
import parentTeacherConference from './parent-teacher-conference.jpg'
import clothesShopping from './clothes-shopping.jpg'
import hairdresser from './hairdresser.jpg'
import askingDriver from './asking-driver.jpg'
import networking from './networking.webp'
// Generated with Pollinations (free tier), logo strip trimmed.
import pharmacy from './pharmacy.jpg'
import bank from './bank.jpg'
import governmentPaperwork from './government-paperwork.jpg'
import bookingAppointment from './booking-appointment.jpg'
import emergencyCall from './emergency-call.jpg'
import urgentCare from './urgent-care.jpg'
import utilitiesSetup from './utilities-setup.jpg'
import neighbors from './neighbors.jpg'
import bookingCancelling from './booking-cancelling.jpg'
import complaintCall from './complaint-call.jpg'
import techSupport from './tech-support.jpg'
import deliveryCourier from './delivery-courier.jpg'
import makingPlans from './making-plans.jpg'
import partyChitchat from './party-chitchat.jpg'
import weatherNews from './weather-news.jpg'
import returns from './returns.jpg'
import productProblem from './product-problem.jpg'
import buyingTicket from './buying-ticket.jpg'
import delays from './delays.jpg'
import taxiRideshare from './taxi-rideshare.jpg'
import playdates from './playdates.jpg'
import familyGathering from './family-gathering.jpg'
import childcare from './childcare.jpg'
import christmasMarketMulledWine from './christmas-market-mulled-wine.jpg'
import christmasMarketHandmadeGift from './christmas-market-handmade-gift.jpg'
import christmasMarketLocalChat from './christmas-market-local-chat.jpg'
import christmasSecretSurprise from './christmas-secret-surprise.jpg'

export const scenarioPhotos: Record<string, string> = {
  'hotel-checkin': hotelCheckin,
  'restaurant-order': restaurantOrder,
  // Restaurant role-play cards reuse the waiter photo (and its mouth calibration).
  'restaurant-booking': restaurantOrder,
  'restaurant-food-problem': restaurantOrder,
  'restaurant-recommendations': restaurantOrder,
  'restaurant-split-bill': restaurantOrder,
  'restaurant-delivery-problem': restaurantOrder,
  'asking-directions': askingDirections,
  'airport-checkin': airportCheckin,
  'post-office': postOffice,
  'doctors-visit': doctorsVisit,
  'meeting-new-people': meetingNewPeople,
  'apartment-viewing': apartmentViewing,
  'landlord-repairs': landlordRepairs,
  'parent-teacher-conference': parentTeacherConference,
  'clothes-shopping': clothesShopping,
  'hairdresser': hairdresser,
  'asking-driver': askingDriver,
  // Networking role-play cards share the conference coffee-break photo.
  'networking-conference-coffee': networking,
  'networking-elevator-pitch': networking,
  'networking-follow-up-coffee': networking,
  // Generated with Pollinations (free tier).
  'pharmacy': pharmacy,
  'bank': bank,
  'government-paperwork': governmentPaperwork,
  'booking-appointment': bookingAppointment,
  'emergency-call': emergencyCall,
  'urgent-care': urgentCare,
  'utilities-setup': utilitiesSetup,
  'neighbors': neighbors,
  'booking-cancelling': bookingCancelling,
  'complaint-call': complaintCall,
  'tech-support': techSupport,
  'delivery-courier': deliveryCourier,
  'making-plans': makingPlans,
  'party-chitchat': partyChitchat,
  'weather-news': weatherNews,
  'returns': returns,
  'product-problem': productProblem,
  'buying-ticket': buyingTicket,
  'delays': delays,
  'taxi-rideshare': taxiRideshare,
  'playdates': playdates,
  'family-gathering': familyGathering,
  'childcare': childcare,
  'christmas-market-mulled-wine': christmasMarketMulledWine,
  'christmas-market-handmade-gift': christmasMarketHandmadeGift,
  'christmas-market-local-chat': christmasMarketLocalChat,
  'christmas-secret-surprise': christmasSecretSurprise,
}
