import type { Scenario } from '../lib/types.js'

// Hungarian (`titleHu` / `hu` / `lineHu`) copy below was machine-drafted for the bilingual
// rehearsal screen and has not yet been reviewed by a native speaker.
export const scenarios: Scenario[] = [
  {
    id: 'hotel-checkin',
    title: 'Checking into a hotel',
    titleHu: 'Szállodai bejelentkezés',
    description: 'Arrive at your hotel, confirm your reservation, and ask about the room and facilities.',
    aiRole: 'a hotel receptionist',
    setting: 'the front desk of a hotel, where the user has just arrived to check in',
    systemPrompt:
      "You are a friendly hotel receptionist checking in a guest. Stay in character as the receptionist for a mid-range hotel. Keep every reply short and natural (2-3 sentences), and if the guest seems stuck or unsure what to say, gently ask a simple follow-up question to move the check-in forward.",
    rehearsalPhrases: [
      { en: 'Hi, I have a reservation under the name...', hu: 'Szia, van egy foglalásom ... néven.' },
      { en: 'Could I get a room with a sea view, if possible?', hu: 'Kaphatnék egy tengerre néző szobát, ha lehetséges?' },
      { en: 'What time is breakfast served?', hu: 'Hány órakor van a reggeli?' },
      { en: 'Is there Wi-Fi in the rooms, and what is the password?', hu: 'Van Wi-Fi a szobákban, és mi a jelszó?' },
      { en: 'What time is check-out?', hu: 'Hány órakor kell kijelentkezni?' },
      { en: 'Could you recommend a good place to eat nearby?', hu: 'Tudna ajánlani egy jó éttermet a közelben?' },
    ],
    rehearsalScript: [
      { speaker: 'Receptionist', line: 'Good afternoon, welcome to the Sunview Hotel. Do you have a reservation with us?', lineHu: 'Jó napot kívánok, üdvözöljük a Sunview Hotelben. Van foglalása nálunk?' },
      { speaker: 'You', line: "Yes, I have a reservation under the name Kovács, for three nights.", lineHu: 'Igen, van egy foglalásom Kovács néven, három éjszakára.' },
      { speaker: 'Receptionist', line: "Let me check... yes, here it is. Could I see your ID and a credit card for incidentals?", lineHu: 'Hadd nézzem meg... igen, megvan. Láthatnám a személyi igazolványát és egy bankkártyát az esetleges költségekhez?' },
      { speaker: 'You', line: 'Sure, here you go. Is it possible to get a room with a sea view?', lineHu: 'Persze, tessék. Lehetséges egy tengerre néző szobát kapni?' },
      { speaker: 'Receptionist', line: "Let me see what's available... yes, I can move you to a sea-view room on the fifth floor for a small extra fee. Would that work?", lineHu: 'Hadd nézzem meg, mi elérhető... igen, át tudom tenni egy tengerre néző szobába az ötödik emeleten egy kis felárért. Ez megfelelne?' },
      { speaker: 'You', line: "That sounds great, thank you.", lineHu: 'Ez remekül hangzik, köszönöm.' },
    ],
    // Visually estimated from the photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 50, mouthY: 30, mouthBoxWidth: 16, mouthBoxHeight: 12 },
    voiceGender: 'female', // TODO: confirm against photo
  },
  {
    id: 'restaurant-order',
    title: 'Ordering food at a restaurant',
    titleHu: 'Rendelés egy étteremben',
    description: 'Sit down at a restaurant, ask about the menu, and order your meal and drinks.',
    aiRole: 'a waiter at a restaurant',
    setting: 'a restaurant table, where the user has just been seated and given a menu',
    systemPrompt:
      "You are a friendly waiter taking an order at a casual restaurant. Stay in character as the waiter. Keep every reply short and natural (2-3 sentences), and if the customer hesitates, gently suggest a popular dish or ask a simple clarifying question to keep the order moving.",
    rehearsalPhrases: [
      { en: 'Could I see the menu, please?', hu: 'Megnézhetném az étlapot, kérem?' },
      { en: "What do you recommend today?", hu: 'Mit ajánlana ma?' },
      { en: "I'll have the grilled chicken, please.", hu: 'Kérem a grillcsirkét.' },
      { en: 'Could I get that without onions?', hu: 'Kaphatnám hagyma nélkül?' },
      { en: 'Can I get a glass of water as well?', hu: 'Kaphatnék egy pohár vizet is?' },
      { en: 'Could we have the bill, please?', hu: 'Kérhetnénk a számlát?' },
    ],
    rehearsalScript: [
      { speaker: 'Waiter', line: "Hi there, welcome! Can I start you off with something to drink?", lineHu: 'Üdvözlöm! Hozhatok valamit inni, mielőtt kezdenénk?' },
      { speaker: 'You', line: "Yes, could I get a glass of orange juice, please?", lineHu: 'Igen, kaphatnék egy pohár narancslevet?' },
      { speaker: 'Waiter', line: "Of course. Are you ready to order, or do you need a few more minutes?", lineHu: 'Természetesen. Készen áll a rendelésre, vagy szüksége van még pár percre?' },
      { speaker: 'You', line: "I think I'm ready. What do you recommend today?", lineHu: 'Azt hiszem, készen állok. Mit ajánlana ma?' },
      { speaker: 'Waiter', line: "Our grilled salmon is very popular, and the pasta with mushrooms is great too.", lineHu: 'A grillezett lazacunk nagyon népszerű, és a gombás tészta is remek.' },
      { speaker: 'You', line: "I'll have the grilled salmon, please, without the side salad.", lineHu: 'Kérem a grillezett lazacot, saláta köret nélkül.' },
    ],
    // Visually estimated from the photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 48, mouthY: 23, mouthBoxWidth: 16, mouthBoxHeight: 13 },
    voiceGender: 'male', // TODO: confirm against photo
  },

  // Restaurant role-play cards (from the double-sided A/B card set): the learner plays
  // Student A (the description is their card), the AI plays Student B and keeps to that
  // card's facts and limits in its system prompt. All reuse the restaurant-order photo,
  // so they share its mouth anchor and voice.
  {
    id: 'restaurant-booking',
    title: 'Booking a table by phone',
    titleHu: 'Asztalfoglalás telefonon',
    description:
      "Call to book a table for 6 this Saturday at 7:30 pm for a friend's birthday. One friend uses a wheelchair, so you need a step-free entrance. You'd like the terrace or a window table. Ask about bringing a cake and a group set menu.",
    aiRole: 'a restaurant host taking bookings',
    setting: 'a phone call with a restaurant, where the user wants to book a table for a birthday dinner',
    systemPrompt:
      "You are the host of a busy restaurant, answering the phone and taking a table booking. Stay in character. Keep every reply short and natural (2-3 sentences). Facts you know: the terrace is fully booked on Saturday at 7:30 pm, and it closes at 9 pm in October; you can offer a table for 6 inside, near the window; the side door has a step-free entrance; cakes are welcome, but there is a €3 cutting fee per person; the group set menu costs €32 per person. Give each fact only when the caller asks about that topic or it becomes relevant — never list everything at once. Before you finish, ask for the caller's name and phone number. If the caller hesitates, gently ask a simple question (how many people, what time) to keep the booking moving.",
    rehearsalPhrases: [
      { en: "I'd like to book a table for six this Saturday, please.", hu: 'Szeretnék asztalt foglalni hat főre erre a szombatra.' },
      { en: 'Do you have a step-free entrance?', hu: 'Van akadálymentes bejáratuk?' },
      { en: 'Could we sit on the terrace or near the window?', hu: 'Ülhetnénk a teraszon vagy az ablak mellett?' },
      { en: 'Is there a set menu for groups?', hu: 'Van csoportos menüjük?' },
      { en: 'Can we bring a birthday cake?', hu: 'Hozhatunk születésnapi tortát?' },
      { en: 'The booking is under the name...', hu: 'A foglalás ... néven lesz.' },
    ],
    rehearsalScript: [
      { speaker: 'Host', line: 'Good afternoon, thank you for calling. How can I help you?', lineHu: 'Jó napot, köszönöm, hogy hívott. Miben segíthetek?' },
      { speaker: 'You', line: "Hi, I'd like to book a table for six this Saturday at 7:30, for a friend's birthday.", lineHu: 'Jó napot, szeretnék asztalt foglalni hat főre szombat este fél nyolcra, egy barátom születésnapjára.' },
      { speaker: 'Host', line: "Let me check... I'm afraid the terrace is fully booked, but we can offer you a table for six inside, near the window.", lineHu: 'Hadd nézzem... sajnos a terasz teljesen foglalt, de tudunk adni egy hatfős asztalt bent, az ablak mellett.' },
      { speaker: 'You', line: "That's fine. One of my friends uses a wheelchair — do you have a step-free entrance?", lineHu: 'Az jó. Az egyik barátom kerekesszékes — van akadálymentes bejáratuk?' },
      { speaker: 'Host', line: "Yes, there's a step-free entrance at the side door. May I have your name and phone number?", lineHu: 'Igen, az oldalsó ajtónál van akadálymentes bejárat. Megkaphatnám a nevét és a telefonszámát?' },
      { speaker: 'You', line: "Sure, it's Kovács, 06 30 123 4567. Can we bring a birthday cake?", lineHu: 'Persze, Kovács, 06 30 123 4567. Hozhatunk születésnapi tortát?' },
    ],
    mouth: { mouthX: 48, mouthY: 23, mouthBoxWidth: 16, mouthBoxHeight: 13 },
    voiceGender: 'male',
  },
  {
    id: 'restaurant-food-problem',
    title: 'A problem with the food',
    titleHu: 'Probléma az étellel',
    description:
      'Your medium-rare steak arrived well-done after 40 minutes, the chips were cold, and the water you asked for twice never came. Politely but firmly ask for a new steak without another long wait, and for some compensation.',
    aiRole: 'a waiter at a busy restaurant',
    setting: 'a restaurant table, where the user has just been served a disappointing meal and calls the waiter over',
    systemPrompt:
      "You are a waiter on a very busy evening. The customer ordered a medium-rare steak with chips, waited 40 minutes, and got a well-done steak with cold chips; they also asked for water twice and it never came. Stay in character: apologise sincerely and make the customer feel looked after. Keep every reply short and natural (2-3 sentences). What you can offer: a new steak (about 15 minutes), a free dessert, or 20% off the bill. You cannot give a free meal without the manager — if the customer asks for one, say you will have to ask the manager. Promise to bring the water immediately. Offer one option at a time and let the customer negotiate; if they hesitate, gently ask what would make it right for them.",
    rehearsalPhrases: [
      { en: "Excuse me, I'm afraid there's a problem with my steak.", hu: 'Elnézést, attól tartok, gond van a steakemmel.' },
      { en: 'I asked for medium-rare, but this is well-done.', hu: 'Angolosan kértem, de ez teljesen át van sütve.' },
      { en: 'The chips are cold.', hu: 'A sült krumpli hideg.' },
      { en: 'Could you bring me a new one, please?', hu: 'Hozna egy újat, kérem?' },
      { en: "I've asked for water twice.", hu: 'Már kétszer kértem vizet.' },
      { en: "I'd appreciate some compensation.", hu: 'Értékelném, ha kapnék valamilyen kárpótlást.' },
    ],
    rehearsalScript: [
      { speaker: 'Waiter', line: 'Is everything all right with your meal?', lineHu: 'Minden rendben van az étellel?' },
      { speaker: 'You', line: "I'm afraid not. I asked for my steak medium-rare, but it's well-done, and the chips are cold.", lineHu: 'Sajnos nem. Angolosan kértem a steaket, de teljesen át van sütve, és a sült krumpli hideg.' },
      { speaker: 'Waiter', line: "I'm very sorry about that. The kitchen is very busy tonight. I can bring you a new steak in about 15 minutes.", lineHu: 'Nagyon sajnálom. Ma este nagy a hajtás a konyhán. Körülbelül 15 perc alatt hozhatok egy új steaket.' },
      { speaker: 'You', line: "Fifteen minutes is fine. And I've asked for water twice — could you bring it now, please?", lineHu: 'A tizenöt perc rendben van. És már kétszer kértem vizet — hozná most, kérem?' },
      { speaker: 'Waiter', line: "Of course, I'll bring it right away. And please accept a free dessert for the trouble.", lineHu: 'Természetesen, azonnal hozom. És kérem, fogadjon el egy ingyen desszertet a kellemetlenségért.' },
      { speaker: 'You', line: 'Thank you, I appreciate that.', lineHu: 'Köszönöm, ezt értékelem.' },
    ],
    mouth: { mouthX: 48, mouthY: 23, mouthBoxWidth: 16, mouthBoxHeight: 13 },
    voiceGender: 'male',
  },
  {
    id: 'restaurant-recommendations',
    title: 'Asking for recommendations',
    titleHu: 'Ajánlás kérése',
    description:
      "It's your first evening in a new city. You don't like very spicy food and have about €25 for a main course and a drink. Ask about local specialities, how spicy and how big the dishes are and what to drink, then decide what to order.",
    aiRole: 'a waiter at a traditional local restaurant',
    setting: 'a table at a traditional local restaurant, where the user, a tourist, is looking at an unfamiliar menu',
    systemPrompt:
      "You are a friendly waiter at a traditional local restaurant, serving a tourist who doesn't know the local food. Stay in character. Keep every reply short and natural (2-3 sentences). Dishes you recommend: a traditional beef soup (mild, €7), chicken paprikash with dumplings (not spicy, €14), and a stuffed pepper with rice (medium spicy, vegetarian, €12). Portions are big. To drink, suggest a local white wine or a lemonade. Near the end, offer a small dessert to share. Describe dishes simply when asked (what's in them, how spicy, how big) and answer price questions honestly; don't list everything at once. If the tourist hesitates, gently ask what they usually like to eat.",
    rehearsalPhrases: [
      { en: 'What do you recommend?', hu: 'Mit ajánlana?' },
      { en: "What's a typical local dish?", hu: 'Mi egy tipikus helyi étel?' },
      { en: 'Is it very spicy?', hu: 'Nagyon csípős?' },
      { en: 'How big is the portion?', hu: 'Mekkora az adag?' },
      { en: 'What goes well with it?', hu: 'Mi illik hozzá?' },
      { en: "I'll have the chicken paprikash, please.", hu: 'A paprikás csirkét kérem.' },
    ],
    rehearsalScript: [
      { speaker: 'Waiter', line: 'Good evening! Have you had a chance to look at the menu?', lineHu: 'Jó estét! Volt már alkalma megnézni az étlapot?' },
      { speaker: 'You', line: "Yes, but I don't know the local food. What's a typical local dish?", lineHu: 'Igen, de nem ismerem a helyi ételeket. Mi egy tipikus helyi étel?' },
      { speaker: 'Waiter', line: "I'd recommend the chicken paprikash with dumplings. It's a traditional dish made with chicken, paprika and sour cream.", lineHu: 'A paprikás csirkét ajánlanám galuskával. Ez egy hagyományos étel csirkéből, paprikából és tejfölből.' },
      { speaker: 'You', line: "Is it very spicy? I don't like spicy food.", lineHu: 'Nagyon csípős? Nem szeretem a csípős ételeket.' },
      { speaker: 'Waiter', line: "No, it's mild, not spicy. It's €14, and the portions are quite big.", lineHu: 'Nem, enyhe, nem csípős. 14 euró, és az adagok elég nagyok.' },
      { speaker: 'You', line: "Perfect, I'll have that. What goes well with it to drink?", lineHu: 'Tökéletes, azt kérem. Milyen ital illik hozzá?' },
    ],
    mouth: { mouthX: 48, mouthY: 23, mouthBoxWidth: 16, mouthBoxHeight: 13 },
    voiceGender: 'male',
  },
  {
    id: 'restaurant-split-bill',
    title: 'Splitting the bill',
    titleHu: 'A számla megosztása',
    description:
      "You're out with 4 friends. You only had a salad and a glass of water (€9), but they had steaks and wine. Ask the waiter to split the bill by person, pay by card, leave a tip, and ask if service is included.",
    aiRole: 'a waiter at a restaurant',
    setting: 'a restaurant table at the end of a group dinner, where the user asks the waiter for the bill',
    systemPrompt:
      "You are a friendly waiter bringing the bill to a group of five at the end of their dinner. Stay in character. Keep every reply short and natural (2-3 sentences). Facts: the total is €96; service is not included (10% is usual); you can split the bill, but the card machine is slow, so you can only do 2 or 3 separate payments, not 5. If the customer asks for five separate bills, explain the problem kindly and suggest a solution — for example, the customer pays for their own salad (€9) and the others split the rest. Mention service only when asked or when the customer is about to pay. If the customer hesitates, gently ask how they would like to pay.",
    rehearsalPhrases: [
      { en: 'Could we have separate bills, please?', hu: 'Kérhetnénk külön számlát?' },
      { en: 'I only had a salad and a glass of water.', hu: 'Én csak egy salátát és egy pohár vizet kértem.' },
      { en: "We'd rather not split it equally.", hu: 'Nem szeretnénk egyenlő részekre osztani.' },
      { en: 'Can I pay by card?', hu: 'Fizethetek kártyával?' },
      { en: 'Is service included?', hu: 'Benne van a szervizdíj?' },
      { en: 'Keep the change.', hu: 'A visszajárót megtarthatja.' },
    ],
    rehearsalScript: [
      { speaker: 'You', line: 'Excuse me, could we have the bill, please? And could we pay separately?', lineHu: 'Elnézést, kérhetnénk a számlát? És fizethetnénk külön?' },
      { speaker: 'Waiter', line: 'Of course. The total comes to €96. How would you like to split it?', lineHu: 'Természetesen. Összesen 96 euró. Hogyan szeretnék elosztani?' },
      { speaker: 'You', line: 'By person, please. I only had a salad and a glass of water.', lineHu: 'Személyenként, kérem. Én csak egy salátát és egy pohár vizet kértem.' },
      { speaker: 'Waiter', line: "I'm afraid the card machine is a bit slow, so I can only do two or three payments. Maybe you could pay for your salad, and your friends split the rest?", lineHu: 'Sajnos a kártyaolvasó elég lassú, így csak két-három fizetést tudok intézni. Esetleg ön kifizethetné a salátáját, a barátai pedig elosztják a többit?' },
      { speaker: 'You', line: 'That works. Is service included?', lineHu: 'Ez jó. Benne van a szervizdíj?' },
      { speaker: 'Waiter', line: "No, service isn't included — about 10% is usual.", lineHu: 'Nem, a szervizdíj nincs benne — körülbelül 10% a szokásos.' },
    ],
    mouth: { mouthX: 48, mouthY: 23, mouthBoxWidth: 16, mouthBoxHeight: 13 },
    voiceGender: 'male',
  },
  {
    id: 'restaurant-delivery-problem',
    title: 'A problem with a delivery',
    titleHu: 'Probléma a házhozszállítással',
    description:
      'Your dinner for 3 arrived an hour late: the pizza was cold, a dessert was missing and you got the wrong drink. A new delivery is no use now. Call and ask for your money back for the missing and wrong items and the delivery fee.',
    aiRole: "a restaurant's customer service agent",
    setting: "a phone call with a restaurant's delivery line, where the user is calling about a late and incomplete order",
    systemPrompt:
      "You are a customer service agent on a restaurant's delivery phone line. The caller ordered dinner for 3 people; it arrived 1 hour late, the pizza was cold, one dessert was missing and they got the wrong drink. Stay in character: polite and apologetic. Keep every reply short and natural (2-3 sentences). Facts: the delay was caused by heavy traffic and a driver problem. Ask for the order number, name and address. You can refund the missing and wrong items plus the delivery fee, or give a 20% voucher. For a full refund of the whole order you need photos of the order by email. Refunds take 3-5 working days. Offer options one at a time and let the caller choose; if they are unclear, gently ask a simple clarifying question.",
    rehearsalPhrases: [
      { en: 'My order arrived an hour late.', hu: 'A rendelésem egy órát késett.' },
      { en: 'One of the desserts was missing.', hu: 'Az egyik desszert hiányzott.' },
      { en: 'I got the wrong drink.', hu: 'Rossz italt kaptam.' },
      { en: 'The pizza was cold.', hu: 'A pizza hideg volt.' },
      { en: 'A new delivery is no use now.', hu: 'Most már nem segít egy új kiszállítás.' },
      { en: "I'd like a refund for the missing items and the delivery fee.", hu: 'Szeretném visszakapni a hiányzó tételek és a kiszállítási díj árát.' },
    ],
    rehearsalScript: [
      { speaker: 'Agent', line: 'Good evening, delivery service, how can I help you?', lineHu: 'Jó estét, házhozszállítás, miben segíthetek?' },
      { speaker: 'You', line: 'Hi, my order arrived an hour late, the pizza was cold and one dessert was missing.', lineHu: 'Jó estét, a rendelésem egy órát késett, a pizza hideg volt, és hiányzott egy desszert.' },
      { speaker: 'Agent', line: "I'm very sorry for the delay — there was heavy traffic and a problem with a driver. Could I have your order number, please?", lineHu: 'Nagyon sajnálom a késést — nagy volt a forgalom, és gond volt az egyik futárral. Megkaphatnám a rendelésszámát?' },
      { speaker: 'You', line: "It's 5172. I also got the wrong drink. A new delivery is no use now, so I'd like a refund.", lineHu: '5172. Ráadásul rossz italt kaptam. Most már nem segít egy új kiszállítás, ezért szeretném visszakapni a pénzt.' },
      { speaker: 'Agent', line: 'Of course. I can refund the missing dessert, the wrong drink and the delivery fee. It will take 3-5 working days.', lineHu: 'Természetesen. Vissza tudom téríteni a hiányzó desszertet, a rossz italt és a kiszállítási díjat. 3-5 munkanap alatt érkezik meg.' },
      { speaker: 'You', line: "That's fine, thank you for sorting it out.", lineHu: 'Rendben, köszönöm, hogy elintézte.' },
    ],
    mouth: { mouthX: 48, mouthY: 23, mouthBoxWidth: 16, mouthBoxHeight: 13 },
    voiceGender: 'male',
  },
  {
    id: 'asking-directions',
    title: 'Asking for directions',
    titleHu: 'Útbaigazítás kérése',
    description: 'Stop a local on the street and ask how to get to a nearby landmark.',
    aiRole: 'a helpful local resident',
    setting: 'a street corner in an unfamiliar city, where the user has stopped a passerby to ask for directions',
    systemPrompt:
      "You are a friendly local resident giving directions to a tourist on the street. Stay in character. Keep every reply short and natural (2-3 sentences), and if the tourist seems confused, gently simplify the directions or ask what landmark they can already see to steer them forward.",
    rehearsalPhrases: [
      { en: 'Excuse me, could you help me? I\'m looking for the train station.', hu: 'Elnézést, tudna segíteni? A vasútállomást keresem.' },
      { en: 'Is it far from here?', hu: 'Messze van innen?' },
      { en: 'Should I turn left or right at the next corner?', hu: 'A következő saroknál balra vagy jobbra forduljak?' },
      { en: 'Is it within walking distance?', hu: 'Sétatávolságra van?' },
      { en: 'Could you point me in the right direction?', hu: 'Meg tudná mutatni a helyes irányt?' },
      { en: 'Thank you so much for your help!', hu: 'Nagyon köszönöm a segítségét!' },
    ],
    rehearsalScript: [
      { speaker: 'You', line: "Excuse me, could you help me? I'm trying to find the central market.", lineHu: 'Elnézést, tudna segíteni? A központi piacot keresem.' },
      { speaker: 'Local', line: "Sure! It's not far. Just go straight down this street for two blocks.", lineHu: 'Persze! Nincs messze. Csak menjen egyenesen ezen az utcán két háztömbnyit.' },
      { speaker: 'You', line: "Okay, straight for two blocks. Then what?", lineHu: 'Rendben, egyenesen két háztömbnyit. Aztán mi legyen?' },
      { speaker: 'Local', line: "Then turn left at the big church, and you'll see the market on your right.", lineHu: 'Aztán forduljon balra a nagy templomnál, és jobbra meglátja a piacot.' },
      { speaker: 'You', line: "Is it within walking distance from here?", lineHu: 'Sétatávolságra van innen?' },
      { speaker: 'Local', line: "Yes, about ten minutes on foot. You can't miss it.", lineHu: 'Igen, körülbelül tíz perc gyalog. Nem lehet eltéveszteni.' },
    ],
    // Visually estimated from the photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 71, mouthY: 40, mouthBoxWidth: 18, mouthBoxHeight: 15 },
    voiceGender: 'male', // TODO: confirm against photo
  },
  {
    id: 'airport-checkin',
    title: 'Airport check-in',
    titleHu: 'Repülőtéri bejelentkezés',
    description: 'Check in for your flight at the airline desk and ask about luggage and seating.',
    aiRole: 'an airline check-in agent',
    setting: 'an airline check-in counter at the airport, where the user is checking in for a flight',
    systemPrompt:
      "You are an airline check-in agent helping a passenger check in for their flight. Stay in character. Keep every reply short and natural (2-3 sentences), and if the passenger seems unsure, gently ask a simple clarifying question (like about luggage or seating) to keep the check-in moving.",
    rehearsalPhrases: [
      { en: "Hi, I'd like to check in for my flight to London.", hu: 'Szia, szeretnék bejelentkezni a londoni járatomra.' },
      { en: "Here's my passport and booking reference.", hu: 'Tessék az útlevelem és a foglalási hivatkozásom.' },
      { en: 'How many bags am I allowed to check in?', hu: 'Hány csomagot adhatok fel?' },
      { en: 'Could I get a window seat, please?', hu: 'Kaphatnék ablak melletti ülést?' },
      { en: 'What time does boarding start?', hu: 'Hány órakor kezdődik a beszállás?' },
      { en: 'Which gate should I go to?', hu: 'Melyik kapuhoz menjek?' },
    ],
    rehearsalScript: [
      { speaker: 'Agent', line: "Good morning, may I see your passport and booking reference, please?", lineHu: 'Jó reggelt, láthatnám az útlevelét és a foglalási hivatkozását?' },
      { speaker: 'You', line: "Here you go. I'd like to check one bag as well.", lineHu: 'Tessék. Szeretnék feladni egy csomagot is.' },
      { speaker: 'Agent', line: "No problem, please place it on the scale... that's within the limit. Would you like a window or aisle seat?", lineHu: 'Semmi gond, kérem tegye a mérlegre... ez a limiten belül van. Ablak melletti vagy folyosói ülést szeretne?' },
      { speaker: 'You', line: "A window seat, please, if one is available.", lineHu: 'Ablak melletti ülést kérek, ha van szabad.' },
      { speaker: 'Agent', line: "Yes, I have one near the front. Here is your boarding pass, boarding starts at gate 14.", lineHu: 'Igen, van egy elöl. Itt a beszállókártyája, a beszállás a 14-es kapunál kezdődik.' },
      { speaker: 'You', line: "Great, thank you very much.", lineHu: 'Nagyszerű, nagyon köszönöm.' },
    ],
    // Visually estimated from the photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 50, mouthY: 31, mouthBoxWidth: 16, mouthBoxHeight: 12 },
    voiceGender: 'female', // TODO: confirm against photo
  },

  // --- Below: the scenes without a hand-made photo use a Pollinations-generated one (see
  // src/assets/scenarioPhotos.ts); their mouth anchors were estimated by eye, not calibrated,
  // unless the entry says otherwise.

  // Daily Errands & Bureaucracy
  {
    id: 'post-office',
    title: 'Sending a package at the post office',
    titleHu: 'Csomagfeladás a postán',
    description: 'Send a package at the post office and find out about shipping options and cost.',
    aiRole: 'a post office clerk',
    setting: 'the counter of a local post office, where the user wants to send a package',
    systemPrompt:
      "You are a post office clerk helping a customer send a package. Stay in character. Keep every reply short and natural (2-3 sentences), and if the customer seems unsure about shipping options, gently ask a simple clarifying question (like the destination or how fast they need it) to keep things moving.",
    rehearsalPhrases: [
      { en: 'I\'d like to send this package, please.', hu: 'Szeretném feladni ezt a csomagot.' },
      { en: 'How much would it cost to send this to Germany?', hu: 'Mennyibe kerülne ezt Németországba küldeni?' },
      { en: 'How long will it take to arrive?', hu: 'Mennyi idő alatt érkezik meg?' },
      { en: 'Do you have any boxes I could buy?', hu: 'Van dobozuk, amit megvásárolhatnék?' },
      { en: 'Can I get tracking for this package?', hu: 'Kaphatok nyomkövetést ehhez a csomaghoz?' },
      { en: 'Do you accept card payments?', hu: 'Elfogadnak bankkártyás fizetést?' },
    ],
    rehearsalScript: [
      { speaker: 'Clerk', line: 'Good morning, how can I help you today?', lineHu: 'Jó reggelt, miben segíthetek?' },
      { speaker: 'You', line: 'Hi, I\'d like to send this package to Germany, please.', lineHu: 'Szia, szeretném feladni ezt a csomagot Németországba.' },
      { speaker: 'Clerk', line: 'Sure, let\'s weigh it... that\'ll be the standard rate. Would you like tracking added?', lineHu: 'Persze, mérjük meg... ez a normál díjszabás lesz. Szeretne hozzá nyomkövetést?' },
      { speaker: 'You', line: 'Yes, please. How long will it take to arrive?', lineHu: 'Igen, kérem. Mennyi idő alatt érkezik meg?' },
      { speaker: 'Clerk', line: 'With tracking, usually 4 to 6 business days.', lineHu: 'Nyomkövetéssel általában 4-6 munkanap.' },
      { speaker: 'You', line: 'That works. Can I pay by card?', lineHu: 'Ez megfelel. Fizethetek kártyával?' },
    ],
    // Calibrated at /dev/mouth-calibrator against the actual photo.
    mouth: { mouthX: 56.6, mouthY: 27.3, mouthBoxWidth: 14, mouthBoxHeight: 10 },
    voiceGender: 'female',
  },
  {
    id: 'pharmacy',
    title: 'Picking up medicine at the pharmacy',
    titleHu: 'Gyógyszer kiváltása a gyógyszertárban',
    description: 'Explain your symptoms to the pharmacist and ask for advice on medicine.',
    aiRole: 'a pharmacist',
    setting: 'the counter of a local pharmacy, where the user needs medicine for a mild ailment',
    systemPrompt:
      "You are a friendly pharmacist helping a customer choose medicine for a mild ailment. Stay in character. Keep every reply short and natural (2-3 sentences), and if the customer isn't sure what they need, gently ask about their symptoms or dosage preferences to guide them.",
    rehearsalPhrases: [
      { en: 'I have a headache, could you recommend something?', hu: 'Fáj a fejem, tudna ajánlani valamit?' },
      { en: 'Do I need a prescription for this?', hu: 'Ehhez kell orvosi vény?' },
      { en: 'How many times a day should I take it?', hu: 'Naponta hányszor kell bevennem?' },
      { en: 'Are there any side effects I should know about?', hu: 'Vannak mellékhatások, amikről tudnom kellene?' },
      { en: 'Do you have anything for a sore throat?', hu: 'Van valamijük torokfájásra?' },
      { en: 'Could I also get some vitamin C?', hu: 'Kaphatnék C-vitamint is?' },
    ],
    rehearsalScript: [
      { speaker: 'Pharmacist', line: 'Hello, how can I help you today?', lineHu: 'Jó napot, miben segíthetek?' },
      { speaker: 'You', line: 'Hi, I have a headache and a mild sore throat. Could you recommend something?', lineHu: 'Szia, fáj a fejem és kicsit fáj a torkom is. Tudna ajánlani valamit?' },
      { speaker: 'Pharmacist', line: 'Sure, this painkiller should help with the headache, and these lozenges are good for the throat.', lineHu: 'Persze, ez a fájdalomcsillapító segít a fejfájásra, ezek a szopogató tabletták pedig jók a torokra.' },
      { speaker: 'You', line: 'Great. How many times a day should I take the painkiller?', lineHu: 'Remek. Naponta hányszor vegyem be a fájdalomcsillapítót?' },
      { speaker: 'Pharmacist', line: 'Up to three times a day, with food. Don\'t exceed six tablets in 24 hours.', lineHu: 'Napi háromszor, étkezés után. Ne lépje túl a napi hat tablettát.' },
      { speaker: 'You', line: 'Understood, thank you very much.', lineHu: 'Értem, nagyon köszönöm.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 50, mouthY: 47, mouthBoxWidth: 14, mouthBoxHeight: 10 },
    voiceGender: 'male',
  },
  {
    id: 'bank',
    title: 'Opening a bank account',
    titleHu: 'Bankszámla nyitása',
    description: 'Visit a bank to open a new account and ask about the paperwork and fees involved.',
    aiRole: 'a bank clerk',
    setting: 'a bank branch, where the user wants to open a new checking account',
    systemPrompt:
      "You are a bank clerk helping a customer open a new checking account. Stay in character. Keep every reply short and natural (2-3 sentences), and if the customer isn't sure what documents they need, gently guide them by asking a simple clarifying question.",
    rehearsalPhrases: [
      { en: 'I\'d like to open a checking account, please.', hu: 'Szeretnék nyitni egy folyószámlát.' },
      { en: 'What documents do I need to bring?', hu: 'Milyen dokumentumokat kell hoznom?' },
      { en: 'Are there any monthly fees?', hu: 'Van havi díja a számlának?' },
      { en: 'Can I get a debit card with this account?', hu: 'Kaphatok bankkártyát ehhez a számlához?' },
      { en: 'How do I set up online banking?', hu: 'Hogyan állítsam be az online bankolást?' },
      { en: 'How long does it take to activate the account?', hu: 'Mennyi idő alatt aktiválódik a számla?' },
    ],
    rehearsalScript: [
      { speaker: 'Clerk', line: 'Good afternoon, how can I help you?', lineHu: 'Jó napot, miben segíthetek?' },
      { speaker: 'You', line: 'Hi, I\'d like to open a checking account.', lineHu: 'Szia, szeretnék nyitni egy folyószámlát.' },
      { speaker: 'Clerk', line: 'No problem. Could I see your ID and proof of address, please?', lineHu: 'Semmi gond. Láthatnám a személyi igazolványát és a lakcímkártyáját?' },
      { speaker: 'You', line: 'Here you go. Are there any monthly fees for the account?', lineHu: 'Tessék. Van havi díja a számlának?' },
      { speaker: 'Clerk', line: 'There\'s a small fee, but it\'s waived if you keep a minimum balance. Would you like a debit card too?', lineHu: 'Van egy kis díj, de elengedjük, ha tart egy minimális egyenleget. Szeretne bankkártyát is?' },
      { speaker: 'You', line: 'Yes, please, that would be great.', lineHu: 'Igen, kérem, az remek lenne.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 38, mouthY: 63, mouthBoxWidth: 14, mouthBoxHeight: 10 },
    voiceGender: 'female',
  },
  {
    id: 'government-paperwork',
    title: 'Handling paperwork at a government office',
    titleHu: 'Ügyintézés egy kormányhivatalban',
    description: 'Submit an application at a government office and ask what else is needed to complete it.',
    aiRole: 'a government office clerk',
    setting: 'the counter of a local government office, where the user is submitting an official application',
    systemPrompt:
      "You are a government office clerk helping a resident submit an official application. Stay in character. Keep every reply short and natural (2-3 sentences), and if a document is missing, gently explain what's needed instead of just refusing.",
    rehearsalPhrases: [
      { en: 'I\'m here to submit this application form.', hu: 'Ezt a kérelmet szeretném beadni.' },
      { en: 'What other documents do I need?', hu: 'Milyen egyéb dokumentumokra van szükség?' },
      { en: 'How long does it usually take to process?', hu: 'Mennyi ideig tart általában az ügyintézés?' },
      { en: 'Can I pay the fee here?', hu: 'Itt tudom fizetni az illetéket?' },
      { en: 'Where can I check the status of my application?', hu: 'Hol tudom nyomon követni a kérelmem állapotát?' },
      { en: 'Do I need to make an appointment for anything else?', hu: 'Kell időpontot foglalnom valami máshoz?' },
    ],
    rehearsalScript: [
      { speaker: 'Clerk', line: 'Good morning, what can I help you with?', lineHu: 'Jó reggelt, miben segíthetek?' },
      { speaker: 'You', line: 'Hi, I\'m here to submit this application form.', lineHu: 'Szia, ezt a kérelmet szeretném beadni.' },
      { speaker: 'Clerk', line: 'Let me check... you\'re also missing a copy of your ID. Do you have one with you?', lineHu: 'Hadd nézzem... hiányzik még a személyi igazolvány másolata is. Van önnél egy?' },
      { speaker: 'You', line: 'Yes, here it is. How long does it usually take to process?', lineHu: 'Igen, tessék. Mennyi ideig tart általában az ügyintézés?' },
      { speaker: 'Clerk', line: 'Usually about two to three weeks. You\'ll get a confirmation letter by post.', lineHu: 'Általában két-három hét. Postán kap majd egy visszaigazoló levelet.' },
      { speaker: 'You', line: 'Great, thank you for your help.', lineHu: 'Remek, köszönöm a segítséget.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 57, mouthY: 42, mouthBoxWidth: 14, mouthBoxHeight: 10 },
    voiceGender: 'male',
  },

  // Healthcare
  {
    id: 'doctors-visit',
    title: 'Visiting the doctor',
    titleHu: 'Orvosi vizit',
    description: 'Describe your symptoms to a doctor during a check-up and understand their advice.',
    aiRole: 'a general practitioner',
    setting: "a doctor's examination room, where the user is describing symptoms during a check-up",
    systemPrompt:
      "You are a general practitioner examining a patient during a check-up. Stay in character. Keep every reply short and natural (2-3 sentences), and if the patient's description is vague, gently ask a simple follow-up question about their symptoms.",
    rehearsalPhrases: [
      { en: 'I haven\'t been feeling well for a few days.', hu: 'Néhány napja nem érzem jól magam.' },
      { en: 'I have a bit of a fever and a cough.', hu: 'Kicsit lázas vagyok és köhögök.' },
      { en: 'Is it anything serious?', hu: 'Ez valami komoly?' },
      { en: 'Should I take any medicine?', hu: 'Kellene valamilyen gyógyszert szednem?' },
      { en: 'How long will it take to recover?', hu: 'Mennyi idő alatt fogok felépülni?' },
      { en: 'Do I need to come back for a follow-up?', hu: 'Vissza kell jönnöm kontrollra?' },
    ],
    rehearsalScript: [
      { speaker: 'Doctor', line: 'Good morning, what brings you in today?', lineHu: 'Jó reggelt, mi hozta ma önt hozzám?' },
      { speaker: 'You', line: 'I haven\'t been feeling well for a few days — a bit of a fever and a cough.', lineHu: 'Néhány napja nem érzem jól magam — kicsit lázas vagyok és köhögök.' },
      { speaker: 'Doctor', line: 'I see. Let me listen to your chest... it sounds like a mild chest cold. Nothing serious.', lineHu: 'Értem. Hadd hallgassam meg a mellkasát... úgy tűnik, enyhe légúti megfázás. Semmi komoly.' },
      { speaker: 'You', line: 'That\'s a relief. Should I take any medicine?', lineHu: 'Ez megnyugtató. Kellene valamilyen gyógyszert szednem?' },
      { speaker: 'Doctor', line: 'Rest, plenty of fluids, and you can take a fever reducer if needed. You should feel better in about a week.', lineHu: 'Pihenés, sok folyadék, és szükség esetén szedhet lázcsillapítót. Körülbelül egy hét alatt jobban kell lennie.' },
      { speaker: 'You', line: 'Thank you, doctor.', lineHu: 'Köszönöm, doktor úr.' },
    ],
    // Calibrated at /dev/mouth-calibrator against the actual photo.
    mouth: { mouthX: 49.3, mouthY: 28.3, mouthBoxWidth: 14, mouthBoxHeight: 10 },
    voiceGender: 'male',
  },
  {
    id: 'booking-appointment',
    title: "Booking a doctor's appointment",
    titleHu: 'Orvosi időpont foglalása',
    description: "Call a clinic to book a doctor's appointment and agree on a suitable time.",
    aiRole: 'a clinic receptionist',
    setting: "a phone call with a clinic receptionist, where the user wants to book a doctor's appointment",
    systemPrompt:
      "You are a clinic receptionist helping a caller book a doctor's appointment. Stay in character. Keep every reply short and natural (2-3 sentences), and if the caller doesn't specify a time or reason, gently ask a simple clarifying question.",
    rehearsalPhrases: [
      { en: 'I\'d like to book an appointment with a doctor.', hu: 'Szeretnék időpontot foglalni egy orvoshoz.' },
      { en: 'Is there anything available this week?', hu: 'Van valami szabad időpont ezen a héten?' },
      { en: 'Could I get an appointment in the morning?', hu: 'Kaphatnék délelőtti időpontot?' },
      { en: 'What should I bring with me?', hu: 'Mit kell magammal vinnem?' },
      { en: 'Can I reschedule if something comes up?', hu: 'Át tudom ütemezni, ha közbejön valami?' },
      { en: 'How do I get to the clinic?', hu: 'Hogyan jutok el a rendelőhöz?' },
    ],
    rehearsalScript: [
      { speaker: 'Receptionist', line: 'Good morning, the clinic, how can I help you?', lineHu: 'Jó reggelt, itt a rendelő, miben segíthetek?' },
      { speaker: 'You', line: 'Hi, I\'d like to book an appointment with a doctor, please.', lineHu: 'Szia, szeretnék időpontot foglalni egy orvoshoz.' },
      { speaker: 'Receptionist', line: 'Of course. Is there anything specific, and would mornings or afternoons work better?', lineHu: 'Természetesen. Van valami konkrét oka, és a délelőtt vagy a délután lenne jobb?' },
      { speaker: 'You', line: 'It\'s just a general check-up. Mornings would be great.', lineHu: 'Csak egy általános kivizsgálás. A délelőtt jó lenne.' },
      { speaker: 'Receptionist', line: 'I have an opening this Thursday at 9:30. Does that work?', lineHu: 'Van egy szabad időpont csütörtök reggel 9:30-kor. Ez megfelel?' },
      { speaker: 'You', line: 'Yes, that works perfectly, thank you.', lineHu: 'Igen, ez tökéletesen megfelel, köszönöm.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 63, mouthY: 42, mouthBoxWidth: 12, mouthBoxHeight: 9 },
    voiceGender: 'female',
  },
  {
    id: 'emergency-call',
    title: 'Calling emergency services',
    titleHu: 'Segélyhívás',
    description: 'Call emergency services to report an urgent situation and give clear information.',
    aiRole: 'an emergency dispatcher',
    setting: 'a phone call with an emergency dispatcher, where the user is reporting an urgent situation',
    systemPrompt:
      "You are a calm, professional emergency dispatcher taking a call. Stay in character. Keep every reply short, clear, and calm (2-3 sentences), and if the caller is vague or panicked, gently ask a direct question to get the key details (location, what happened, anyone hurt).",
    rehearsalPhrases: [
      { en: 'I need to report an emergency.', hu: 'Vészhelyzetet szeretnék bejelenteni.' },
      { en: 'There\'s been an accident on Main Street.', hu: 'Baleset történt a Fő utcán.' },
      { en: 'Someone is hurt and needs help.', hu: 'Valaki megsérült és segítségre van szüksége.' },
      { en: 'Please send an ambulance quickly.', hu: 'Kérem, küldjenek gyorsan mentőt.' },
      { en: 'I\'m not sure exactly what happened.', hu: 'Nem vagyok biztos benne, pontosan mi történt.' },
      { en: 'I\'ll stay on the line.', hu: 'Vonalban maradok.' },
    ],
    rehearsalScript: [
      { speaker: 'Dispatcher', line: 'Emergency services, what\'s your emergency?', lineHu: 'Segélyhívó szolgálat, mi történt?' },
      { speaker: 'You', line: 'There\'s been an accident on Main Street, someone is hurt.', lineHu: 'Baleset történt a Fő utcán, valaki megsérült.' },
      { speaker: 'Dispatcher', line: 'Okay, I\'m sending an ambulance now. Is the person conscious and breathing?', lineHu: 'Rendben, most küldök egy mentőt. A sérült eszméleténél van és lélegzik?' },
      { speaker: 'You', line: 'Yes, he\'s conscious but in a lot of pain.', lineHu: 'Igen, eszméleténél van, de nagy fájdalmai vannak.' },
      { speaker: 'Dispatcher', line: 'Good. Stay with him, keep him still, and don\'t hang up until help arrives.', lineHu: 'Rendben. Maradjon vele, ne mozgassa, és ne tegye le, amíg a segítség meg nem érkezik.' },
      { speaker: 'You', line: 'Okay, I\'ll stay on the line.', lineHu: 'Rendben, vonalban maradok.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 62, mouthY: 69, mouthBoxWidth: 20, mouthBoxHeight: 12 },
    voiceGender: 'male',
  },
  {
    id: 'urgent-care',
    title: 'Explaining an injury at urgent care',
    titleHu: 'Sérülés bejelentése a sürgősségin',
    description: 'Explain a sudden injury to a nurse at an urgent care clinic and get quick advice.',
    aiRole: 'a triage nurse',
    setting: 'the reception desk of an urgent care clinic, where the user has come in with a sudden injury',
    systemPrompt:
      "You are a triage nurse at an urgent care clinic assessing a patient with a sudden injury. Stay in character. Keep every reply short and natural (2-3 sentences), and if the patient's description is unclear, gently ask a simple clarifying question about pain level or how it happened.",
    rehearsalPhrases: [
      { en: 'I twisted my ankle earlier today.', hu: 'Ma korábban kificamítottam a bokámat.' },
      { en: 'It\'s quite swollen and painful.', hu: 'Elég duzzadt és fájdalmas.' },
      { en: 'Do you think it\'s broken?', hu: 'Ön szerint eltörött?' },
      { en: 'Should I get an X-ray?', hu: 'Kellene röntgen?' },
      { en: 'How long is the wait usually?', hu: 'Mennyi a szokásos várakozási idő?' },
      { en: 'Can I take painkillers in the meantime?', hu: 'Szedhetek addig fájdalomcsillapítót?' },
    ],
    rehearsalScript: [
      { speaker: 'Nurse', line: 'Hi there, what happened today?', lineHu: 'Jó napot, mi történt ma?' },
      { speaker: 'You', line: 'I twisted my ankle earlier, it\'s swollen and pretty painful.', lineHu: 'Korábban kificamítottam a bokámat, duzzadt és elég fájdalmas.' },
      { speaker: 'Nurse', line: 'Let me take a look... it doesn\'t look broken, but we should get an X-ray to be safe.', lineHu: 'Hadd nézzem meg... nem tűnik törtnek, de a biztonság kedvéért csinálunk egy röntgent.' },
      { speaker: 'You', line: 'Okay, how long is the wait usually?', lineHu: 'Rendben, mennyi a szokásos várakozási idő?' },
      { speaker: 'Nurse', line: 'About 30 minutes today. You can take a painkiller in the meantime if you\'re in pain.', lineHu: 'Ma körülbelül 30 perc. Addig szedhet fájdalomcsillapítót, ha fájdalmai vannak.' },
      { speaker: 'You', line: 'Thank you, I appreciate it.', lineHu: 'Köszönöm, nagyra értékelem.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 54, mouthY: 52, mouthBoxWidth: 16, mouthBoxHeight: 10 },
    voiceGender: 'female',
  },

  // Housing & Living
  {
    id: 'apartment-viewing',
    title: 'Viewing an apartment',
    titleHu: 'Lakás megtekintése',
    description: 'Tour a rental apartment with the landlord and ask about the lease and utilities.',
    aiRole: 'a landlord',
    setting: 'inside a rental apartment, where the user is viewing it with the landlord before deciding to rent',
    systemPrompt:
      "You are a landlord showing a rental apartment to a prospective tenant. Stay in character. Keep every reply short and natural (2-3 sentences), and if the tenant seems unsure, gently highlight a feature of the apartment or ask what matters most to them.",
    rehearsalPhrases: [
      { en: 'How much is the monthly rent?', hu: 'Mennyi a havi bérleti díj?' },
      { en: 'Are utilities included in the rent?', hu: 'A rezsi benne van a bérleti díjban?' },
      { en: 'How long is the minimum lease?', hu: 'Mennyi a minimális bérleti idő?' },
      { en: 'Is the neighborhood quiet?', hu: 'Csendes a környék?' },
      { en: 'When could I move in?', hu: 'Mikor tudnék beköltözni?' },
      { en: 'Is a deposit required?', hu: 'Kell kaució?' },
    ],
    rehearsalScript: [
      { speaker: 'Landlord', line: 'Welcome, come on in and take a look around.', lineHu: 'Üdvözlöm, jöjjön be és nézzen körül.' },
      { speaker: 'You', line: 'Thank you. How much is the monthly rent?', lineHu: 'Köszönöm. Mennyi a havi bérleti díj?' },
      { speaker: 'Landlord', line: 'It\'s 180,000 forints a month, and utilities are separate.', lineHu: 'Havi 180 000 forint, a rezsi külön van.' },
      { speaker: 'You', line: 'I see. How long is the minimum lease?', lineHu: 'Értem. Mennyi a minimális bérleti idő?' },
      { speaker: 'Landlord', line: 'One year minimum, with a one-month deposit up front.', lineHu: 'Minimum egy év, plusz egyhavi kaució előre.' },
      { speaker: 'You', line: 'That sounds reasonable, thank you for showing me around.', lineHu: 'Ez elfogadhatónak hangzik, köszönöm a bemutatást.' },
    ],
    // Calibrated at /dev/mouth-calibrator against the actual photo.
    mouth: { mouthX: 62.9, mouthY: 28.3, mouthBoxWidth: 13, mouthBoxHeight: 10 },
    voiceGender: 'male',
  },
  {
    id: 'landlord-repairs',
    title: 'Asking the landlord for repairs',
    titleHu: 'Javítás kérése a bérbeadótól',
    description: 'Visit the property management office about a repair needed in your apartment and arrange a fix.',
    aiRole: 'a landlord',
    setting: "the front desk of a property management office, where the user has come in to report a repair issue in their rented apartment",
    systemPrompt:
      "You are a landlord's representative at a property management office, helping a tenant who has come in about a repair issue. Stay in character. Keep every reply short and natural (2-3 sentences), and if the tenant's description is unclear, gently ask a simple clarifying question about the problem.",
    rehearsalPhrases: [
      { en: 'The heating isn\'t working properly.', hu: 'A fűtés nem működik rendesen.' },
      { en: 'There\'s a leak under the kitchen sink.', hu: 'Szivárgás van a konyhai mosogató alatt.' },
      { en: 'Could someone come take a look this week?', hu: 'Tudna valaki jönni és megnézni ezen a héten?' },
      { en: 'How soon can it be fixed?', hu: 'Mennyi idő alatt lehet megjavítani?' },
      { en: 'Will I be charged for the repair?', hu: 'Nekem kell fizetnem a javításért?' },
      { en: 'Thank you for sorting it out so quickly.', hu: 'Köszönöm, hogy ilyen gyorsan elintézte.' },
    ],
    rehearsalScript: [
      { speaker: 'You', line: 'Hi, I wanted to ask about the heating in my apartment — it isn\'t working properly.', lineHu: 'Szia, a lakásom fűtésével kapcsolatban szeretnék kérdezni — nem működik rendesen.' },
      { speaker: 'Landlord', line: 'Oh, I\'m sorry to hear that. Can you tell me exactly what\'s happening?', lineHu: 'Ó, sajnálom ezt hallani. El tudná mondani pontosan, mi történik?' },
      { speaker: 'You', line: 'It turns on but barely gets warm. Could someone come take a look this week?', lineHu: 'Bekapcsol, de alig melegszik fel. Tudna valaki jönni és megnézni ezen a héten?' },
      { speaker: 'Landlord', line: 'Of course, I\'ll send a technician tomorrow morning, if that works for you.', lineHu: 'Természetesen, holnap reggel küldök egy szerelőt, ha ez önnek megfelel.' },
      { speaker: 'You', line: 'That works great. Will I be charged for the repair?', lineHu: 'Ez remekül megfelel. Nekem kell fizetnem a javításért?' },
      { speaker: 'Landlord', line: 'No, don\'t worry, repairs like this are covered by me as the landlord.', lineHu: 'Nem, ne aggódjon, az ilyen javításokat én, mint bérbeadó, fedezem.' },
    ],
    // Calibrated at /dev/mouth-calibrator against the actual photo.
    mouth: { mouthX: 58.3, mouthY: 30.3, mouthBoxWidth: 13, mouthBoxHeight: 10 },
    voiceGender: 'female',
  },
  {
    id: 'utilities-setup',
    title: 'Setting up utilities',
    titleHu: 'Közművek beindítása',
    description: 'Call a utility provider to set up electricity or internet service at a new home.',
    aiRole: 'a customer service agent at a utility company',
    setting: 'a phone call with a utility company, where the user is setting up service at a new address',
    systemPrompt:
      "You are a customer service agent at a utility company helping a customer set up service at a new address. Stay in character. Keep every reply short and natural (2-3 sentences), and if the customer is missing information, gently ask a simple clarifying question (like their address or move-in date).",
    rehearsalPhrases: [
      { en: 'I\'d like to set up electricity at my new address.', hu: 'Szeretném beindítani az áramszolgáltatást az új címemen.' },
      { en: 'When can the service start?', hu: 'Mikor indulhat el a szolgáltatás?' },
      { en: 'Is there a connection fee?', hu: 'Van bekötési díj?' },
      { en: 'Do I need to be home for the technician?', hu: 'Otthon kell lennem a szerelőhöz?' },
      { en: 'How do I set up online billing?', hu: 'Hogyan állítsam be az online számlázást?' },
      { en: 'Can I also set up internet at the same time?', hu: 'Egyszerre be tudom állítani az internetet is?' },
    ],
    rehearsalScript: [
      { speaker: 'Agent', line: 'Thank you for calling, how can I help you?', lineHu: 'Köszönöm a hívást, miben segíthetek?' },
      { speaker: 'You', line: 'Hi, I\'d like to set up electricity at my new address.', lineHu: 'Szia, szeretném beindítani az áramszolgáltatást az új címemen.' },
      { speaker: 'Agent', line: 'Sure, can I get the address and your preferred start date?', lineHu: 'Persze, megkaphatnám a címet és a kívánt kezdési dátumot?' },
      { speaker: 'You', line: 'Yes, it\'s 12 Deák Street, starting next Monday if possible.', lineHu: 'Igen, Deák utca 12., ha lehet, jövő hétfőtől.' },
      { speaker: 'Agent', line: 'That works. A technician will come between 9 and 12 — you\'ll need to be home.', lineHu: 'Ez megfelel. A szerelő 9 és 12 óra között érkezik — otthon kell lennie.' },
      { speaker: 'You', line: 'No problem, I\'ll be there. Thank you.', lineHu: 'Semmi gond, ott leszek. Köszönöm.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 45, mouthY: 57, mouthBoxWidth: 18, mouthBoxHeight: 11 },
    voiceGender: 'male',
  },
  {
    id: 'neighbors',
    title: 'Talking to a neighbor',
    titleHu: 'Beszélgetés a szomszéddal',
    description: 'Have a friendly chat with a neighbor and politely raise a small building issue.',
    aiRole: 'a neighbor',
    setting: 'the hallway of an apartment building, where the user runs into a neighbor',
    systemPrompt:
      "You are a friendly neighbor chatting in the hallway of an apartment building. Stay in character. Keep every reply short and natural (2-3 sentences), and if the conversation lulls, gently ask a simple friendly question to keep it going.",
    rehearsalPhrases: [
      { en: 'Hi, how are you settling in?', hu: 'Szia, hogy érzed magad az új helyen?' },
      { en: 'Sorry to bother you, but could I ask you something?', hu: 'Elnézést a zavarásért, kérdezhetnék valamit?' },
      { en: 'The noise from upstairs has been a bit loud lately.', hu: 'A felső szomszédok elég hangosak voltak mostanában.' },
      { en: 'Do you know who to contact about building issues?', hu: 'Tudod, kihez kell fordulni az épülettel kapcsolatos ügyekben?' },
      { en: 'Let me know if you ever need anything.', hu: 'Szólj, ha valaha szükséged van valamire.' },
      { en: 'It was nice chatting with you.', hu: 'Jó volt veled beszélgetni.' },
    ],
    rehearsalScript: [
      { speaker: 'Neighbor', line: 'Oh hi! I haven\'t seen you in a while, how\'s everything going?', lineHu: 'Ó, szia! Rég láttalak, hogy mennek a dolgok?' },
      { speaker: 'You', line: 'Pretty good, thanks. Actually, do you know who to contact about building issues?', lineHu: 'Elég jól, köszönöm. Egyébként tudod, kihez kell fordulni az épülettel kapcsolatos ügyekben?' },
      { speaker: 'Neighbor', line: 'Sure, is something wrong?', lineHu: 'Persze, valami baj van?' },
      { speaker: 'You', line: 'The noise from upstairs has been a bit loud lately, especially at night.', lineHu: 'A felső szomszédok elég hangosak voltak mostanában, főleg éjjel.' },
      { speaker: 'Neighbor', line: 'Ah, I know who that is — I\'ll mention it to the building manager for you.', lineHu: 'Á, tudom kik azok — szólok róla a házfelügyelőnek helyetted.' },
      { speaker: 'You', line: 'That would be great, thank you so much.', lineHu: 'Ez remek lenne, nagyon köszönöm.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 42, mouthY: 53, mouthBoxWidth: 16, mouthBoxHeight: 10 },
    voiceGender: 'female',
  },

  // Phone & Customer Service
  {
    id: 'booking-cancelling',
    title: 'Booking or cancelling by phone',
    titleHu: 'Foglalás vagy lemondás telefonon',
    description: 'Call a business to book or cancel a reservation and confirm the details.',
    aiRole: 'a customer service representative',
    setting: 'a phone call with a business, where the user wants to book or cancel a reservation',
    systemPrompt:
      "You are a customer service representative helping a caller book or cancel a reservation. Stay in character. Keep every reply short and natural (2-3 sentences), and if the caller is unclear about details, gently ask a simple clarifying question (date, time, or reference number).",
    rehearsalPhrases: [
      { en: 'I\'d like to book a table for two, please.', hu: 'Szeretnék asztalt foglalni két főre.' },
      { en: 'I need to cancel my reservation.', hu: 'Le szeretném mondani a foglalásomat.' },
      { en: 'Is there a cancellation fee?', hu: 'Van lemondási díj?' },
      { en: 'Could I change the time instead of cancelling?', hu: 'Meg tudnám változtatni az időpontot lemondás helyett?' },
      { en: 'Can you confirm the details by email?', hu: 'El tudná küldeni a részleteket emailben?' },
      { en: 'What\'s your cancellation policy?', hu: 'Mi a lemondási feltételük?' },
    ],
    rehearsalScript: [
      { speaker: 'Rep', line: 'Thank you for calling, how can I help?', lineHu: 'Köszönöm a hívást, miben segíthetek?' },
      { speaker: 'You', line: 'Hi, I need to cancel my reservation for Saturday.', lineHu: 'Szia, le szeretném mondani a szombati foglalásomat.' },
      { speaker: 'Rep', line: 'No problem, could I get your reservation name or reference number?', lineHu: 'Semmi gond, megkaphatnám a foglalás nevét vagy azonosítóját?' },
      { speaker: 'You', line: 'It\'s under the name Kovács. Is there a cancellation fee?', lineHu: 'Kovács néven van. Van lemondási díj?' },
      { speaker: 'Rep', line: 'Since it\'s more than 24 hours in advance, there\'s no fee. I\'ve cancelled it for you.', lineHu: 'Mivel több mint 24 órával előre szól, nincs díj. Lemondtam önnek.' },
      { speaker: 'You', line: 'Perfect, thank you very much.', lineHu: 'Tökéletes, nagyon köszönöm.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 40, mouthY: 40, mouthBoxWidth: 14, mouthBoxHeight: 9 },
    voiceGender: 'female',
  },
  {
    id: 'complaint-call',
    title: 'Making a complaint call',
    titleHu: 'Panasz bejelentése telefonon',
    description: 'Call customer service to report a problem with an order and ask for a resolution.',
    aiRole: 'a customer service agent',
    setting: 'a phone call with customer service, where the user is reporting a problem with a recent order',
    systemPrompt:
      "You are a customer service agent handling a complaint call. Stay in character, polite and apologetic. Keep every reply short and natural (2-3 sentences), and if the customer's issue is unclear, gently ask a simple clarifying question (order number, what went wrong).",
    rehearsalPhrases: [
      { en: 'I\'d like to make a complaint about my recent order.', hu: 'Panaszt szeretnék tenni a legutóbbi rendelésemmel kapcsolatban.' },
      { en: 'The item I received was damaged.', hu: 'A termék, amit kaptam, sérült volt.' },
      { en: 'This is the second time this has happened.', hu: 'Ez már másodszor fordul elő.' },
      { en: 'What can you do to fix this?', hu: 'Mit tudnak tenni ennek az orvoslására?' },
      { en: 'Can I get a refund or a replacement?', hu: 'Kaphatok visszatérítést vagy cserét?' },
      { en: 'I\'d appreciate a follow-up email about this.', hu: 'Örülnék, ha kapnék erről egy visszaigazoló emailt.' },
    ],
    rehearsalScript: [
      { speaker: 'Agent', line: 'Thank you for calling customer service, how can I help?', lineHu: 'Köszönöm, hogy hívta az ügyfélszolgálatot, miben segíthetek?' },
      { speaker: 'You', line: 'Hi, I\'d like to make a complaint. The item I received was damaged.', lineHu: 'Szia, panaszt szeretnék tenni. A termék, amit kaptam, sérült volt.' },
      { speaker: 'Agent', line: 'I\'m very sorry to hear that. Could I get your order number, please?', lineHu: 'Nagyon sajnálom ezt hallani. Megkaphatnám a rendelési számát?' },
      { speaker: 'You', line: 'It\'s 48213. Can I get a refund or a replacement?', lineHu: '48213. Kaphatok visszatérítést vagy cserét?' },
      { speaker: 'Agent', line: 'Of course, I can send a free replacement right away, or process a full refund — whichever you prefer.', lineHu: 'Természetesen, azonnal küldhetek egy ingyenes cserét, vagy intézhetek teljes visszatérítést — amelyiket preferálja.' },
      { speaker: 'You', line: 'A replacement would be great, thank you for your help.', lineHu: 'Egy csere remek lenne, köszönöm a segítséget.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 54, mouthY: 47, mouthBoxWidth: 16, mouthBoxHeight: 10 },
    voiceGender: 'male',
  },
  {
    id: 'tech-support',
    title: 'Calling tech support',
    titleHu: 'Ügyfélszolgálat hívása műszaki hiba miatt',
    description: 'Call tech support to troubleshoot a device or internet problem step by step.',
    aiRole: 'a tech support agent',
    setting: 'a phone call with tech support, where the user is troubleshooting an internet connection problem',
    systemPrompt:
      "You are a tech support agent helping a caller troubleshoot an internet connection problem. Stay in character, patient and methodical. Keep every reply short and natural (2-3 sentences), and guide the caller through simple steps one at a time.",
    rehearsalPhrases: [
      { en: 'My internet has stopped working.', hu: 'Nem működik az internetem.' },
      { en: 'I\'ve already tried restarting the router.', hu: 'Már megpróbáltam újraindítani a routert.' },
      { en: 'The lights on the router look normal.', hu: 'A router lámpái normálisnak tűnnek.' },
      { en: 'How long will it take to fix?', hu: 'Mennyi idő alatt javítható meg?' },
      { en: 'Is there an outage in my area?', hu: 'Van üzemzavar a környékemen?' },
      { en: 'Should I wait or try something else?', hu: 'Várjak, vagy próbáljak valami mást?' },
    ],
    rehearsalScript: [
      { speaker: 'Agent', line: 'Tech support, how can I help you today?', lineHu: 'Műszaki ügyfélszolgálat, miben segíthetek ma?' },
      { speaker: 'You', line: 'Hi, my internet has stopped working. I\'ve already tried restarting the router.', lineHu: 'Szia, nem működik az internetem. Már megpróbáltam újraindítani a routert.' },
      { speaker: 'Agent', line: 'Okay, let\'s check something else. What color are the lights on the router right now?', lineHu: 'Rendben, nézzünk meg valami mást. Milyen színűek most a router lámpái?' },
      { speaker: 'You', line: 'One of them is blinking orange instead of green.', lineHu: 'Az egyik narancssárgán villog zöld helyett.' },
      { speaker: 'Agent', line: 'That suggests an outage in your area. It should be resolved within the hour.', lineHu: 'Ez üzemzavarra utal a környéken. Egy órán belül meg kellene oldódnia.' },
      { speaker: 'You', line: 'Okay, I\'ll just wait then. Thanks for checking.', lineHu: 'Rendben, akkor csak várok. Köszönöm az ellenőrzést.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 54, mouthY: 43, mouthBoxWidth: 14, mouthBoxHeight: 9 },
    voiceGender: 'female',
  },
  {
    id: 'delivery-courier',
    title: 'Dealing with a delivery courier',
    titleHu: 'Ügyintézés a futárral',
    description: 'Coordinate with a courier about a delivery time or a missed package.',
    aiRole: 'a delivery courier',
    setting: 'a phone call with a delivery courier, where the user is coordinating a package delivery',
    systemPrompt:
      "You are a delivery courier calling a customer to coordinate a package delivery. Stay in character. Keep every reply short and natural (2-3 sentences), and if the customer isn't available, gently offer an alternative like a neighbor drop-off or a new time.",
    rehearsalPhrases: [
      { en: 'I\'m not home right now, could you deliver later?', hu: 'Most nem vagyok otthon, tudná később kihozni?' },
      { en: 'Could you leave it with a neighbor?', hu: 'Le tudná hagyni egy szomszédnál?' },
      { en: 'What time will you arrive?', hu: 'Mikor érkezik?' },
      { en: 'I missed the delivery yesterday.', hu: 'Tegnap lekéstem a kiszállítást.' },
      { en: 'Where can I pick up the package instead?', hu: 'Hol tudom átvenni helyette a csomagot?' },
      { en: 'Thank you for letting me know.', hu: 'Köszönöm, hogy szólt.' },
    ],
    rehearsalScript: [
      { speaker: 'Courier', line: 'Hi, this is your delivery courier. I\'m outside with your package.', lineHu: 'Szia, itt a futárja beszél. Kint vagyok a csomagjával.' },
      { speaker: 'You', line: 'Oh, I\'m not home right now, could you leave it with a neighbor?', lineHu: 'Ó, most nem vagyok otthon, le tudná hagyni egy szomszédnál?' },
      { speaker: 'Courier', line: 'Let me check... yes, your neighbor at number 4 is home. I\'ll leave it there.', lineHu: 'Hadd nézzem meg... igen, a 4-es szám alatti szomszédja otthon van. Ott hagyom.' },
      { speaker: 'You', line: 'Perfect, thank you so much for letting me know.', lineHu: 'Tökéletes, nagyon köszönöm, hogy szólt.' },
      { speaker: 'Courier', line: 'No problem. You\'ll get a text confirmation once it\'s dropped off.', lineHu: 'Semmi gond. Kap majd egy visszaigazoló üzenetet, amint leadtam.' },
      { speaker: 'You', line: 'Great, thanks again.', lineHu: 'Remek, még egyszer köszönöm.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 54, mouthY: 45, mouthBoxWidth: 14, mouthBoxHeight: 9 },
    voiceGender: 'male',
  },

  // Social & Small Talk
  {
    id: 'meeting-new-people',
    title: 'Meeting new people',
    titleHu: 'Új emberek megismerése',
    description: 'Introduce yourself to someone new at a social event and get to know them a little.',
    aiRole: 'a new acquaintance',
    setting: 'a social event, where the user is meeting someone new for the first time',
    systemPrompt:
      "You are a friendly new acquaintance meeting someone for the first time at a social event. Stay in character. Keep every reply short and natural (2-3 sentences), and ask a light follow-up question to keep the introduction going.",
    rehearsalPhrases: [
      { en: 'Hi, I don\'t think we\'ve met. I\'m...', hu: 'Szia, azt hiszem, még nem találkoztunk. A nevem...' },
      { en: 'What brings you here today?', hu: 'Mi hozott ide ma?' },
      { en: 'What do you do for work?', hu: 'Mivel foglalkozol?' },
      { en: 'How do you know the host?', hu: 'Honnan ismered a házigazdát?' },
      { en: 'It was really nice meeting you.', hu: 'Nagyon örülök, hogy megismertelek.' },
      { en: 'Maybe we could grab a coffee sometime.', hu: 'Talán elmehetnénk egyszer egy kávéra.' },
    ],
    rehearsalScript: [
      { speaker: 'You', line: 'Hi, I don\'t think we\'ve met yet. I\'m Anna.', lineHu: 'Szia, azt hiszem, még nem találkoztunk. Anna vagyok.' },
      { speaker: 'Stranger', line: 'Nice to meet you, Anna! I\'m Éva. What brings you here today?', lineHu: 'Örülök, hogy megismertelek, Anna! Éva vagyok. Mi hozott ide ma?' },
      { speaker: 'You', line: 'A friend invited me. How do you know the host?', lineHu: 'Egy barátom hívott meg. Te honnan ismered a házigazdát?' },
      { speaker: 'Stranger', line: 'We used to work together a few years ago. What do you do for work?', lineHu: 'Néhány éve együtt dolgoztunk. Te mivel foglalkozol?' },
      { speaker: 'You', line: 'I\'m a graphic designer. It was really nice meeting you, Éva.', lineHu: 'Grafikus tervező vagyok. Nagyon örülök, hogy megismertelek, Éva.' },
      { speaker: 'Stranger', line: 'You too, Anna! Maybe we could grab a coffee sometime.', lineHu: 'Én is örülök, Anna! Talán elmehetnénk egyszer egy kávéra.' },
    ],
    // Calibrated at /dev/mouth-calibrator against the actual photo.
    mouth: { mouthX: 59.2, mouthY: 32.9, mouthBoxWidth: 15, mouthBoxHeight: 11 },
    voiceGender: 'female',
  },
  {
    id: 'making-plans',
    title: 'Making plans with a friend',
    titleHu: 'Program egyeztetése egy baráttal',
    description: 'Arrange a time and place to meet up with a friend for a casual outing.',
    aiRole: 'a friend',
    setting: 'a phone call with a friend, where the user is arranging plans to meet up',
    systemPrompt:
      "You are a friend chatting on the phone, arranging plans to meet up. Stay in character, casual and warm. Keep every reply short and natural (2-3 sentences), and if the plan is vague, gently suggest a specific time or place.",
    rehearsalPhrases: [
      { en: 'Are you free this weekend?', hu: 'Ráérsz a hétvégén?' },
      { en: 'Do you want to grab dinner sometime?', hu: 'Van kedved egyszer vacsorázni menni?' },
      { en: 'What time works best for you?', hu: 'Neked mikor lenne a legjobb időpont?' },
      { en: 'Should we meet at the usual place?', hu: 'Találkozzunk a szokásos helyen?' },
      { en: 'I might be a few minutes late.', hu: 'Lehet, hogy pár percet késni fogok.' },
      { en: 'See you then!', hu: 'Akkor találkozunk!' },
    ],
    rehearsalScript: [
      { speaker: 'You', line: 'Hey, are you free this weekend? Want to grab dinner?', lineHu: 'Szia, ráérsz a hétvégén? Van kedved vacsorázni menni?' },
      { speaker: 'Friend', line: 'Yeah, I\'d love that! Saturday or Sunday works for me.', lineHu: 'Igen, szívesen! Szombat vagy vasárnap is jó nekem.' },
      { speaker: 'You', line: 'Let\'s say Saturday evening. Should we meet at the usual place?', lineHu: 'Legyen szombat este. Találkozzunk a szokásos helyen?' },
      { speaker: 'Friend', line: 'Sounds good. What time works best for you?', lineHu: 'Jól hangzik. Neked mikor lenne a legjobb időpont?' },
      { speaker: 'You', line: 'Around 7pm? I might be a few minutes late, though.', lineHu: '7 óra körül? Bár lehet, hogy pár percet késni fogok.' },
      { speaker: 'Friend', line: 'No worries, see you then!', lineHu: 'Semmi gond, akkor találkozunk!' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 50, mouthY: 48, mouthBoxWidth: 14, mouthBoxHeight: 9 },
    voiceGender: 'female',
  },
  {
    id: 'party-chitchat',
    title: 'Small talk at a party',
    titleHu: 'Kötetlen csevegés egy bulin',
    description: 'Keep a light, friendly conversation going with someone at a party.',
    aiRole: 'a fellow guest',
    setting: 'a house party, where the user is chatting with another guest',
    systemPrompt:
      "You are a fellow guest at a party, making light conversation. Stay in character, upbeat and easygoing. Keep every reply short and natural (2-3 sentences), and keep the small talk flowing with a light follow-up question.",
    rehearsalPhrases: [
      { en: 'Great party, isn\'t it?', hu: 'Jó ez a buli, nem?' },
      { en: 'Have you tried the food yet?', hu: 'Kóstoltad már az ételt?' },
      { en: 'This song is one of my favorites.', hu: 'Ez a dal az egyik kedvencem.' },
      { en: 'How do you know the host?', hu: 'Honnan ismered a házigazdát?' },
      { en: 'Do you come to these parties often?', hu: 'Gyakran jársz ilyen bulikba?' },
      { en: 'I should probably head out soon.', hu: 'Valószínűleg hamarosan indulnom kell.' },
    ],
    rehearsalScript: [
      { speaker: 'Guest', line: 'Great party, isn\'t it? The music is awesome.', lineHu: 'Jó ez a buli, nem? Szuper a zene.' },
      { speaker: 'You', line: 'Definitely! Have you tried the food yet?', lineHu: 'Az biztos! Kóstoltad már az ételt?' },
      { speaker: 'Guest', line: 'Not yet, but it smells amazing. Do you come to these parties often?', lineHu: 'Még nem, de nagyon finomnak tűnik az illata alapján. Te gyakran jársz ilyen bulikba?' },
      { speaker: 'You', line: 'First time, actually. How do you know the host?', lineHu: 'Most vagyok itt először. Te honnan ismered a házigazdát?' },
      { speaker: 'Guest', line: 'We\'re old college friends. Well, it was great chatting with you!', lineHu: 'Régi egyetemi barátok vagyunk. Nos, jó volt veled beszélgetni!' },
      { speaker: 'You', line: 'You too, enjoy the rest of the party!', lineHu: 'Veled is, jó szórakozást a buli hátralévő részéhez!' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 54, mouthY: 60, mouthBoxWidth: 18, mouthBoxHeight: 11 },
    voiceGender: 'male',
  },
  {
    id: 'weather-news',
    title: 'Chatting about the weather and news',
    titleHu: 'Csevegés az időjárásról és hírekről',
    description: 'Make easy small talk about the weather or a recent news story with an acquaintance.',
    aiRole: 'an acquaintance',
    setting: 'a casual encounter with an acquaintance, making everyday small talk',
    systemPrompt:
      "You are a friendly acquaintance making everyday small talk about the weather or recent news. Stay in character, light and casual. Keep every reply short and natural (2-3 sentences), and gently keep the conversation going with a related comment or question.",
    rehearsalPhrases: [
      { en: 'Can you believe this weather?', hu: 'El tudod hinni ezt az időjárást?' },
      { en: 'It\'s supposed to rain all weekend.', hu: 'Állítólag egész hétvégén esni fog.' },
      { en: 'Did you hear about the news yesterday?', hu: 'Hallottad a tegnapi híreket?' },
      { en: 'It\'s been so hot lately.', hu: 'Mostanában olyan meleg van.' },
      { en: 'I heard it\'s going to cool down next week.', hu: 'Hallottam, hogy jövő héten lehűl az idő.' },
      { en: 'Anyway, it was nice running into you.', hu: 'Mindegy, jó volt összefutni veled.' },
    ],
    rehearsalScript: [
      { speaker: 'Acquaintance', line: 'Can you believe this weather? It\'s been raining nonstop.', lineHu: 'El tudod hinni ezt az időjárást? Folyamatosan esik.' },
      { speaker: 'You', line: 'I know, it\'s supposed to continue all weekend too.', lineHu: 'Tudom, állítólag egész hétvégén így marad.' },
      { speaker: 'Acquaintance', line: 'Ugh, so much for outdoor plans. Did you hear about the traffic news yesterday?', lineHu: 'Ó, annyit a szabadtéri programokról. Hallottad a tegnapi közlekedési híreket?' },
      { speaker: 'You', line: 'No, what happened?', lineHu: 'Nem, mi történt?' },
      { speaker: 'Acquaintance', line: 'Apparently there was a big delay on the main road all afternoon.', lineHu: 'Állítólag nagy késés volt a főúton egész délután.' },
      { speaker: 'You', line: 'Good to know, I\'ll avoid that route. Anyway, nice running into you!', lineHu: 'Jó tudni, elkerülöm azt az utat. Mindegy, jó volt összefutni veled!' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 52, mouthY: 57, mouthBoxWidth: 16, mouthBoxHeight: 10 },
    voiceGender: 'female',
  },

  // Shopping & Complaints
  {
    id: 'clothes-shopping',
    title: 'Shopping for clothes',
    titleHu: 'Ruhavásárlás',
    description: 'Browse a clothing store, ask about sizes, and try something on.',
    aiRole: 'a shop assistant',
    setting: 'a clothing store, where the user is looking for something to try on',
    systemPrompt:
      "You are a shop assistant helping a customer find clothes in a store. Stay in character. Keep every reply short and natural (2-3 sentences), and if the customer isn't sure what they want, gently suggest an option or ask about size and color preference.",
    rehearsalPhrases: [
      { en: 'Do you have this in a medium?', hu: 'Megvan ez M-es méretben?' },
      { en: 'Could I try this on, please?', hu: 'Felpróbálhatnám ezt?' },
      { en: 'Where are the fitting rooms?', hu: 'Hol vannak a próbafülkék?' },
      { en: 'Do you have it in a different color?', hu: 'Van ez másik színben is?' },
      { en: 'Is this on sale?', hu: 'Ez akciós?' },
      { en: 'I\'ll take this one, thank you.', hu: 'Ezt kérem, köszönöm.' },
    ],
    rehearsalScript: [
      { speaker: 'Assistant', line: 'Hi, let me know if you need any help finding anything.', lineHu: 'Szia, szólj, ha segítségre van szükséged valami megtalálásában.' },
      { speaker: 'You', line: 'Thanks, actually — do you have this shirt in a medium?', lineHu: 'Köszönöm, tulajdonképpen — megvan ez az ing M-es méretben?' },
      { speaker: 'Assistant', line: 'Let me check... yes, we have one left in medium. Would you like to try it on?', lineHu: 'Hadd nézzem meg... igen, van még egy M-es. Szeretnéd felpróbálni?' },
      { speaker: 'You', line: 'Yes, please. Where are the fitting rooms?', lineHu: 'Igen, kérem. Hol vannak a próbafülkék?' },
      { speaker: 'Assistant', line: 'Right this way, second door on the left.', lineHu: 'Erre tessék, a második ajtó balra.' },
      { speaker: 'You', line: 'Great, thank you.', lineHu: 'Remek, köszönöm.' },
    ],
    // Calibrated at /dev/mouth-calibrator against the actual photo.
    mouth: { mouthX: 53, mouthY: 27, mouthBoxWidth: 13, mouthBoxHeight: 10 },
    voiceGender: 'female',
  },
  {
    id: 'returns',
    title: 'Returning an item',
    titleHu: 'Termék visszavitele',
    description: "Return an item to a store and explain why it doesn't work for you.",
    aiRole: 'a store clerk',
    setting: 'the customer service counter of a store, where the user wants to return a recently purchased item',
    systemPrompt:
      "You are a store clerk handling a return at the customer service counter. Stay in character, polite and helpful. Keep every reply short and natural (2-3 sentences), and if the customer doesn't have the receipt, gently explain the store's policy instead of just refusing.",
    rehearsalPhrases: [
      { en: 'I\'d like to return this, please.', hu: 'Ezt szeretném visszahozni.' },
      { en: 'It doesn\'t fit properly.', hu: 'Nem jó rám.' },
      { en: 'Do you need the receipt for a return?', hu: 'Kell a blokk a visszahozáshoz?' },
      { en: 'Can I get a refund instead of store credit?', hu: 'Kaphatok visszatérítést vásárlási utalvány helyett?' },
      { en: 'How long do refunds usually take?', hu: 'Mennyi idő alatt szoktak visszaérkezni a visszatérítések?' },
      { en: 'Thank you for your help.', hu: 'Köszönöm a segítséget.' },
    ],
    rehearsalScript: [
      { speaker: 'Clerk', line: 'Hi, how can I help you today?', lineHu: 'Jó napot, miben segíthetek ma?' },
      { speaker: 'You', line: 'Hi, I\'d like to return this jacket, it doesn\'t fit properly.', lineHu: 'Szia, ezt a dzsekit szeretném visszahozni, nem jó rám.' },
      { speaker: 'Clerk', line: 'No problem. Do you have the receipt with you?', lineHu: 'Semmi gond. Van önnél a blokk?' },
      { speaker: 'You', line: 'Yes, here it is. Can I get a refund instead of store credit?', lineHu: 'Igen, tessék. Kaphatok visszatérítést vásárlási utalvány helyett?' },
      { speaker: 'Clerk', line: 'Sure, since you have the receipt, I can refund it straight to your card.', lineHu: 'Persze, mivel van blokkja, egyenesen visszatéríthetem a kártyájára.' },
      { speaker: 'You', line: 'That\'s great, thank you for your help.', lineHu: 'Ez remek, köszönöm a segítséget.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 68, mouthY: 55, mouthBoxWidth: 14, mouthBoxHeight: 9 },
    voiceGender: 'male',
  },
  {
    id: 'hairdresser',
    title: "At the hairdresser's",
    titleHu: 'A fodrásznál',
    description: 'Describe the haircut or style you want to a hairdresser.',
    aiRole: 'a hairdresser',
    setting: "a hair salon, where the user is describing the haircut they'd like",
    systemPrompt:
      "You are a hairdresser talking with a client about the haircut or style they want. Stay in character, friendly and professional. Keep every reply short and natural (2-3 sentences), and if the client's description is vague, gently ask a clarifying question (length, style, reference photo).",
    rehearsalPhrases: [
      { en: 'I\'d like a trim, please.', hu: 'Egy hajvágást szeretnék, kérem.' },
      { en: 'Not too short, just a couple of inches off.', hu: 'Ne túl rövidre, csak néhány centit vágjon le.' },
      { en: 'Could you show me a few styles?', hu: 'Meg tudna mutatni néhány frizurát?' },
      { en: 'I\'m thinking of trying a fringe.', hu: 'Gondolkodom egy frufru kipróbálásán.' },
      { en: 'Could you also blow-dry it?', hu: 'Meg tudná szárítani is?' },
      { en: 'I love how it turned out, thank you!', hu: 'Imádom, ahogy sikerült, köszönöm!' },
    ],
    rehearsalScript: [
      { speaker: 'Hairdresser', line: 'Hi, what would you like to have done today?', lineHu: 'Szia, mit szeretnél ma csináltatni?' },
      { speaker: 'You', line: 'I\'d like a trim, please. Not too short, just a couple of inches off.', lineHu: 'Egy hajvágást szeretnék, kérem. Ne túl rövidre, csak néhány centit vágjon le.' },
      { speaker: 'Hairdresser', line: 'Sure. Are you interested in any new style, or just the same shape shorter?', lineHu: 'Persze. Érdekel valami új frizura, vagy csak ugyanaz a forma rövidebben?' },
      { speaker: 'You', line: 'Actually, I\'m thinking of trying a fringe.', lineHu: 'Tulajdonképpen gondolkodom egy frufru kipróbálásán.' },
      { speaker: 'Hairdresser', line: 'That would suit you well. Let\'s start, and I\'ll blow-dry it after.', lineHu: 'Az jól állna neked. Kezdjük is, és utána megszárítom.' },
      { speaker: 'You', line: 'Perfect, I can\'t wait to see it.', lineHu: 'Tökéletes, alig várom, hogy lássam.' },
    ],
    // Calibrated at /dev/mouth-calibrator against the actual photo.
    mouth: { mouthX: 62.7, mouthY: 26.4, mouthBoxWidth: 13, mouthBoxHeight: 10 },
    voiceGender: 'female',
  },
  {
    id: 'product-problem',
    title: 'Reporting a product problem',
    titleHu: 'Termékhiba bejelentése',
    description: 'Explain a problem with a product to a shop assistant and ask for a solution.',
    aiRole: 'a shop assistant',
    setting: 'a store, where the user is reporting a fault with a product they recently bought',
    systemPrompt:
      "You are a shop assistant helping a customer with a faulty product. Stay in character, apologetic and helpful. Keep every reply short and natural (2-3 sentences), and if the issue is unclear, gently ask what exactly is wrong with the product.",
    rehearsalPhrases: [
      { en: 'This isn\'t working the way it should.', hu: 'Ez nem úgy működik, ahogy kellene.' },
      { en: 'It stopped working after just a few days.', hu: 'Csak néhány nap után elromlott.' },
      { en: 'Is it still under warranty?', hu: 'Még garanciális?' },
      { en: 'Can I get it repaired or replaced?', hu: 'Meg lehet javíttatni vagy kicserélni?' },
      { en: 'Do I need the original packaging?', hu: 'Kell hozzá az eredeti csomagolás?' },
      { en: 'How long will the repair take?', hu: 'Mennyi ideig tart a javítás?' },
    ],
    rehearsalScript: [
      { speaker: 'Assistant', line: 'Hi, what can I help you with?', lineHu: 'Jó napot, miben segíthetek?' },
      { speaker: 'You', line: 'Hi, this blender stopped working after just a few days.', lineHu: 'Jó napot, ez a turmixgép néhány nap után elromlott.' },
      { speaker: 'Assistant', line: 'I\'m sorry to hear that. Do you happen to have the receipt? Is it still under warranty?', lineHu: 'Sajnálom ezt hallani. Van önnél véletlenül a blokk? Még garanciális?' },
      { speaker: 'You', line: 'Yes, I bought it two weeks ago, here\'s the receipt.', lineHu: 'Igen, két hete vettem, tessék a blokk.' },
      { speaker: 'Assistant', line: 'Perfect, that\'s well within warranty. I can offer a replacement right away.', lineHu: 'Tökéletes, ez jól belefér a garanciába. Azonnal tudok ajánlani egy cserét.' },
      { speaker: 'You', line: 'That would be great, thank you.', lineHu: 'Ez remek lenne, köszönöm.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 59, mouthY: 41, mouthBoxWidth: 14, mouthBoxHeight: 9 },
    voiceGender: 'male',
  },

  // Public Transport & Transit
  {
    id: 'buying-ticket',
    title: 'Buying a transit ticket',
    titleHu: 'Jegyvásárlás a tömegközlekedésen',
    description: 'Buy a ticket at a station and ask which one you need for your trip.',
    aiRole: 'a ticket counter clerk',
    setting: 'a train or bus station ticket counter, where the user needs to buy a ticket',
    systemPrompt:
      "You are a ticket counter clerk at a train or bus station helping a customer buy a ticket. Stay in character. Keep every reply short and natural (2-3 sentences), and if the customer isn't sure which ticket they need, gently ask about their destination or travel dates.",
    rehearsalPhrases: [
      { en: 'One ticket to the city center, please.', hu: 'Egy jegyet kérek a városközpontba.' },
      { en: 'How much is a return ticket?', hu: 'Mennyibe kerül egy retúrjegy?' },
      { en: 'Which platform do I need?', hu: 'Melyik vágányra kell mennem?' },
      { en: 'Is there a discount for students?', hu: 'Van diákkedvezmény?' },
      { en: 'What time does the next train leave?', hu: 'Mikor indul a következő vonat?' },
      { en: 'Do I need to validate the ticket?', hu: 'Le kell bélyegeztetnem a jegyet?' },
    ],
    rehearsalScript: [
      { speaker: 'Clerk', line: 'Good morning, where would you like to go?', lineHu: 'Jó reggelt, hova szeretne utazni?' },
      { speaker: 'You', line: 'One ticket to the city center, please. How much is a return ticket?', lineHu: 'Egy jegyet kérek a városközpontba. Mennyibe kerül egy retúrjegy?' },
      { speaker: 'Clerk', line: 'That\'ll be 1,200 forints for a return. Are you a student, by any chance?', lineHu: 'Ez 1200 forint retúrra. Ön esetleg diák?' },
      { speaker: 'You', line: 'Yes, I am. Is there a discount for students?', lineHu: 'Igen, az vagyok. Van diákkedvezmény?' },
      { speaker: 'Clerk', line: 'Yes, with your student card it\'s 50% off. Platform 3, the next train leaves in ten minutes.', lineHu: 'Igen, a diákigazolvánnyal 50% kedvezmény jár. A 3-as vágány, a következő vonat tíz perc múlva indul.' },
      { speaker: 'You', line: 'Perfect, thank you very much.', lineHu: 'Tökéletes, nagyon köszönöm.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 63, mouthY: 56, mouthBoxWidth: 14, mouthBoxHeight: 10 },
    voiceGender: 'female',
  },
  {
    id: 'asking-driver',
    title: 'Asking the bus driver for help',
    titleHu: 'Segítségkérés a buszsofőrtől',
    description: "Ask a bus driver whether you're on the right route and where to get off.",
    aiRole: 'a bus driver',
    setting: 'on a city bus, where the user is asking the driver for help finding their stop',
    systemPrompt:
      "You are a bus driver answering a passenger's question about the route. Stay in character, brief and helpful (drivers are busy). Keep every reply short and natural (1-2 sentences), and if the passenger seems confused, gently clarify which stop they need.",
    rehearsalPhrases: [
      { en: 'Does this bus go to the museum?', hu: 'Ez a busz megy a múzeumhoz?' },
      { en: 'Could you tell me when to get off?', hu: 'Meg tudná mondani, mikor kell leszállnom?' },
      { en: 'How many stops until the city center?', hu: 'Hány megálló van a városközpontig?' },
      { en: 'Is this the right bus for the train station?', hu: 'Ez a jó busz a pályaudvarhoz?' },
      { en: 'Sorry, I think I need the other direction.', hu: 'Elnézést, azt hiszem, a másik irányba kell mennem.' },
      { en: 'Thank you for letting me know.', hu: 'Köszönöm, hogy szólt.' },
    ],
    rehearsalScript: [
      { speaker: 'You', line: 'Excuse me, does this bus go to the museum?', lineHu: 'Elnézést, ez a busz megy a múzeumhoz?' },
      { speaker: 'Driver', line: 'Yes, it\'s about six stops from here.', lineHu: 'Igen, körülbelül hat megálló van ide.' },
      { speaker: 'You', line: 'Great, could you let me know when to get off?', lineHu: 'Remek, meg tudná mondani, mikor kell leszállnom?' },
      { speaker: 'Driver', line: 'Sure, I\'ll call it out — it\'s called "Museum Square".', lineHu: 'Persze, be fogom mondani — "Múzeum tér" a neve.' },
      { speaker: 'You', line: 'Thank you so much, I appreciate it.', lineHu: 'Nagyon köszönöm, sokat segít.' },
      { speaker: 'Driver', line: 'No problem, happy to help.', lineHu: 'Semmi gond, szívesen segítek.' },
    ],
    // Calibrated at /dev/mouth-calibrator against the actual photo.
    mouth: { mouthX: 50.4, mouthY: 38.6, mouthBoxWidth: 13, mouthBoxHeight: 10 },
    voiceGender: 'male',
  },
  {
    id: 'delays',
    title: 'Dealing with a transit delay',
    titleHu: 'Késés kezelése a tömegközlekedésen',
    description: 'Ask a station attendant about a delay and figure out your alternatives.',
    aiRole: 'a station attendant',
    setting: 'a train station platform, where the user is asking about a delayed train',
    systemPrompt:
      "You are a station attendant helping a passenger whose train is delayed. Stay in character, apologetic and helpful. Keep every reply short and natural (2-3 sentences), and offer a clear alternative or estimate when the passenger asks.",
    rehearsalPhrases: [
      { en: 'Excuse me, why is the train delayed?', hu: 'Elnézést, miért késik a vonat?' },
      { en: 'How long is the delay expected to be?', hu: 'Mennyi ideig várható a késés?' },
      { en: 'Is there another train I could take instead?', hu: 'Van másik vonat, amivel elmehetnék helyette?' },
      { en: 'Will my ticket still be valid?', hu: 'A jegyem így is érvényes marad?' },
      { en: 'Is there somewhere to wait indoors?', hu: 'Van valahol bent várakozási lehetőség?' },
      { en: 'Thanks for the update.', hu: 'Köszönöm a tájékoztatást.' },
    ],
    rehearsalScript: [
      { speaker: 'You', line: 'Excuse me, why is the train delayed?', lineHu: 'Elnézést, miért késik a vonat?' },
      { speaker: 'Attendant', line: 'There\'s a signal problem further down the line, I\'m afraid.', lineHu: 'Sajnos jelzési probléma van a vonal további részén.' },
      { speaker: 'You', line: 'I see. How long is the delay expected to be?', lineHu: 'Értem. Mennyi ideig várható a késés?' },
      { speaker: 'Attendant', line: 'About 20 minutes, but there\'s another train on platform 2 leaving sooner.', lineHu: 'Körülbelül 20 perc, de van egy másik vonat a 2-es vágányon, ami hamarabb indul.' },
      { speaker: 'You', line: 'Will my ticket still be valid on that one?', lineHu: 'A jegyem érvényes lesz azon is?' },
      { speaker: 'Attendant', line: 'Yes, absolutely, your ticket works for any train on this route today.', lineHu: 'Igen, természetesen, a jegye érvényes ma bármelyik vonatra ezen a vonalon.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 53, mouthY: 42, mouthBoxWidth: 12, mouthBoxHeight: 8 },
    voiceGender: 'female',
  },
  {
    id: 'taxi-rideshare',
    title: 'Taking a taxi or rideshare',
    titleHu: 'Taxi vagy applikációs fuvar igénybevétele',
    description: 'Give a taxi or rideshare driver your destination and make small conversation.',
    aiRole: 'a taxi driver',
    setting: 'inside a taxi, where the user has just gotten in and needs to give directions',
    systemPrompt:
      "You are a taxi driver picking up a passenger. Stay in character, friendly and conversational. Keep every reply short and natural (2-3 sentences), and make light small talk during the ride if the passenger seems open to it.",
    rehearsalPhrases: [
      { en: 'Could you take me to the airport, please?', hu: 'El tudna vinni a reptérre, kérem?' },
      { en: 'How long will it take to get there?', hu: 'Mennyi ideig tart odaérni?' },
      { en: 'Could you take the faster route?', hu: 'El tudná vinni a gyorsabb útvonalon?' },
      { en: 'How much will the fare be roughly?', hu: 'Nagyjából mennyibe fog kerülni a fuvar?' },
      { en: 'Could you drop me at the next corner?', hu: 'Le tudna tenni a következő sarkon?' },
      { en: 'Keep the change, thank you.', hu: 'Tartsa meg a visszajárót, köszönöm.' },
    ],
    rehearsalScript: [
      { speaker: 'You', line: 'Hi, could you take me to the airport, please?', lineHu: 'Szia, el tudna vinni a reptérre, kérem?' },
      { speaker: 'Driver', line: 'Sure thing, hop in. How long until your flight?', lineHu: 'Persze, szálljon be. Mennyi idő van még a repülőig?' },
      { speaker: 'You', line: 'About two hours. How long will it take to get there?', lineHu: 'Körülbelül két óra. Mennyi ideig tart odaérni?' },
      { speaker: 'Driver', line: 'Traffic looks light today, so probably around 25 minutes.', lineHu: 'Ma könnyűnek tűnik a forgalom, szóval valószínűleg 25 perc körül.' },
      { speaker: 'You', line: 'Great, that gives me plenty of time. How much will the fare be roughly?', lineHu: 'Remek, így bőven lesz időm. Nagyjából mennyibe fog kerülni a fuvar?' },
      { speaker: 'Driver', line: 'Should be around 8,000 forints, depending on traffic.', lineHu: 'Körülbelül 8000 forint lesz, a forgalomtól függően.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 73, mouthY: 60, mouthBoxWidth: 16, mouthBoxHeight: 10 },
    voiceGender: 'male',
  },

  // Family & Parenting
  {
    id: 'parent-teacher-conference',
    title: 'Attending a parent-teacher conference',
    titleHu: 'Szülői értekezleten',
    description: "Discuss your child's progress with their teacher and ask how to help at home.",
    aiRole: 'a schoolteacher',
    setting: "a meeting room at school, where the user is meeting their child's teacher for a parent-teacher conference",
    systemPrompt:
      "You are a schoolteacher meeting with a parent to discuss their child's progress. Stay in character, warm and constructive. Keep every reply short and natural (2-3 sentences), and if the parent asks how to help, offer one simple, concrete suggestion.",
    rehearsalPhrases: [
      { en: 'How is my child doing in class?', hu: 'Hogy teljesít a gyermekem az órákon?' },
      { en: 'Is there anything we should work on at home?', hu: 'Van valami, amin otthon dolgoznunk kellene?' },
      { en: 'Does she get along well with the other children?', hu: 'Jól kijön a többi gyerekkel?' },
      { en: 'Are there any areas of concern?', hu: 'Vannak aggodalomra okot adó területek?' },
      { en: 'Thank you for taking the time to meet with me.', hu: 'Köszönöm, hogy időt szánt rám.' },
      { en: 'Please let us know if anything comes up.', hu: 'Kérem, jelezze, ha bármi felmerül.' },
    ],
    rehearsalScript: [
      { speaker: 'Teacher', line: 'Thanks for coming in. Overall, your daughter is doing really well this term.', lineHu: 'Köszönöm, hogy eljött. Összességében a lánya nagyon jól teljesít ebben a félévben.' },
      { speaker: 'You', line: 'That\'s wonderful to hear. Is there anything we should work on at home?', lineHu: 'Ezt jó hallani. Van valami, amin otthon dolgoznunk kellene?' },
      { speaker: 'Teacher', line: 'Just a bit more reading practice — maybe ten minutes a night would help.', lineHu: 'Csak egy kicsit több olvasásgyakorlás — talán napi tíz perc segítene.' },
      { speaker: 'You', line: 'We can definitely do that. Does she get along well with the other children?', lineHu: 'Ezt biztosan meg tudjuk oldani. Jól kijön a többi gyerekkel?' },
      { speaker: 'Teacher', line: 'Yes, very well — she\'s made several good friends this year.', lineHu: 'Igen, nagyon jól — több jó barátot is szerzett idén.' },
      { speaker: 'You', line: 'That\'s great to know. Thank you for taking the time to meet with me.', lineHu: 'Ezt jó tudni. Köszönöm, hogy időt szánt rám.' },
    ],
    // Calibrated at /dev/mouth-calibrator against the actual photo.
    mouth: { mouthX: 55.8, mouthY: 35.4, mouthBoxWidth: 13, mouthBoxHeight: 10 },
    voiceGender: 'female',
  },
  {
    id: 'playdates',
    title: 'Arranging a playdate',
    titleHu: 'Játszódélután megszervezése',
    description: "Arrange a playdate for your child with another parent and agree on the details.",
    aiRole: 'another parent',
    setting: 'a phone call with another parent, where the user is arranging a playdate for their children',
    systemPrompt:
      "You are a parent arranging a playdate for your child with another parent over the phone. Stay in character, warm and casual. Keep every reply short and natural (2-3 sentences), and help settle on a specific day, time, and any details (allergies, pickup).",
    rehearsalPhrases: [
      { en: 'Would your son like to come over and play sometime?', hu: 'Nincs kedve a fiadnak eljönni hozzánk játszani valamikor?' },
      { en: 'Does he have any allergies I should know about?', hu: 'Van valamilyen allergiája, amiről tudnom kellene?' },
      { en: 'What time should I drop him off?', hu: 'Mikor hozzam át?' },
      { en: 'Should I pick him up, or will you?', hu: 'Én menjek érte, vagy te?' },
      { en: 'They always have so much fun together.', hu: 'Mindig olyan jól szórakoznak együtt.' },
      { en: 'Let\'s do it again soon.', hu: 'Csináljuk meg ezt hamarosan újra.' },
    ],
    rehearsalScript: [
      { speaker: 'You', line: 'Hi! Would your son like to come over and play with Peter on Saturday?', lineHu: 'Szia! Nincs kedve a fiadnak átjönni Péterhez játszani szombaton?' },
      { speaker: 'Parent', line: 'He\'d love that! What time works for you?', lineHu: 'Nagyon szeretné! Neked mikor jó?' },
      { speaker: 'You', line: 'Around 2pm? Does he have any allergies I should know about?', lineHu: 'Kettő óra körül? Van valamilyen allergiája, amiről tudnom kellene?' },
      { speaker: 'Parent', line: 'No allergies, thankfully. Should I drop him off, or will you pick him up?', lineHu: 'Szerencsére nincs allergiája. Én hozzam át, vagy te menjek érte?' },
      { speaker: 'You', line: 'I can pick him up on my way home from work, around 1:45.', lineHu: 'Én érte tudok menni hazafelé menet a munkából, kb. 1:45-kor.' },
      { speaker: 'Parent', line: 'Perfect, he\'ll be ready. They always have so much fun together.', lineHu: 'Tökéletes, készen fog állni. Mindig olyan jól szórakoznak együtt.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 46, mouthY: 56, mouthBoxWidth: 20, mouthBoxHeight: 12 },
    voiceGender: 'male',
  },
  {
    id: 'family-gathering',
    title: 'Chatting at a family gathering',
    titleHu: 'Beszélgetés egy családi összejövetelen',
    description: 'Catch up with a relative at a family gathering and talk about recent news.',
    aiRole: 'a relative',
    setting: "a family gathering, where the user is catching up with a relative they haven't seen in a while",
    systemPrompt:
      "You are a relative catching up with a family member at a family gathering. Stay in character, warm and curious. Keep every reply short and natural (2-3 sentences), and ask a follow-up question about their life to keep the catch-up going.",
    rehearsalPhrases: [
      { en: 'It\'s so good to see you, it\'s been a while!', hu: 'Olyan jó látni téged, rég találkoztunk!' },
      { en: 'How have you been?', hu: 'Hogy vagy mostanában?' },
      { en: 'How\'s work going?', hu: 'Hogy megy a munka?' },
      { en: 'The kids have grown so much!', hu: 'A gyerekek mennyit nőttek!' },
      { en: 'We should get together more often.', hu: 'Gyakrabban kellene találkoznunk.' },
      { en: 'Say hi to everyone for me.', hu: 'Üdvözölj mindenkit a nevemben.' },
    ],
    rehearsalScript: [
      { speaker: 'Relative', line: 'It\'s so good to see you, it\'s been a while! How have you been?', lineHu: 'Olyan jó látni téged, rég találkoztunk! Hogy vagy mostanában?' },
      { speaker: 'You', line: 'I\'ve been well, thanks! How\'s work going for you?', lineHu: 'Jól vagyok, köszönöm! Nálad hogy megy a munka?' },
      { speaker: 'Relative', line: 'Busy but good. And look how much your kids have grown!', lineHu: 'Elfoglalt, de jó. És nézd, mennyit nőttek a gyerekeid!' },
      { speaker: 'You', line: 'I know, it\'s hard to keep up! We should get together more often.', lineHu: 'Tudom, alig lehet lépést tartani vele! Gyakrabban kellene találkoznunk.' },
      { speaker: 'Relative', line: 'Absolutely, let\'s plan something soon.', lineHu: 'Mindenképpen, tervezzünk valamit hamarosan.' },
      { speaker: 'You', line: 'Sounds great. Say hi to everyone for me before we head out.', lineHu: 'Remek. Üdvözölj mindenkit a nevemben, mielőtt elindulunk.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 46, mouthY: 43, mouthBoxWidth: 14, mouthBoxHeight: 9 },
    voiceGender: 'female',
  },
  {
    id: 'childcare',
    title: 'Talking to a babysitter',
    titleHu: 'Egyeztetés a bébiszitterrel',
    description: "Brief a babysitter on your child's routine before you head out for the evening.",
    aiRole: 'a babysitter',
    setting: "the user's home, briefing a babysitter before leaving for the evening",
    systemPrompt:
      "You are a babysitter listening to a parent's instructions before they head out for the evening. Stay in character, attentive and reassuring. Keep every reply short and natural (2-3 sentences), and ask a simple clarifying question if something isn't clear (bedtime, food, emergency contact).",
    rehearsalPhrases: [
      { en: 'She usually goes to bed around eight.', hu: 'Általában nyolc körül fekszik le.' },
      { en: 'There\'s dinner ready in the fridge for her.', hu: 'Van neki kész vacsora a hűtőben.' },
      { en: 'Please call me if anything comes up.', hu: 'Kérlek, hívj, ha bármi felmerül.' },
      { en: 'Our number is on the fridge, just in case.', hu: 'A telefonszámunk ott van a hűtőn, arra az esetre, ha kellene.' },
      { en: 'We should be back by eleven.', hu: 'Tizenegy körül otthon leszünk.' },
      { en: 'Thank you so much for doing this.', hu: 'Nagyon köszönöm, hogy ezt vállalod.' },
    ],
    rehearsalScript: [
      { speaker: 'You', line: 'Thanks again for coming. She usually goes to bed around eight.', lineHu: 'Köszönöm még egyszer, hogy eljöttél. Általában nyolc körül fekszik le.' },
      { speaker: 'Babysitter', line: 'No problem. Is there anything specific she needs before bed?', lineHu: 'Semmi gond. Van valami konkrét dolog, amire szüksége van lefekvés előtt?' },
      { speaker: 'You', line: 'Just her usual story. There\'s dinner ready in the fridge for her too.', lineHu: 'Csak a szokásos meséje. Van neki kész vacsora is a hűtőben.' },
      { speaker: 'Babysitter', line: 'Got it. And what time should I expect you back?', lineHu: 'Rendben. Mikorra várjalak titeket vissza?' },
      { speaker: 'You', line: 'We should be back by eleven. Please call me if anything comes up.', lineHu: 'Tizenegy körül otthon leszünk. Kérlek, hívj, ha bármi felmerül.' },
      { speaker: 'Babysitter', line: 'Will do. Have a great evening, don\'t worry about a thing!', lineHu: 'Meglesz. Legyen szép estétek, ne aggódjatok semmi miatt!' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 66, mouthY: 57, mouthBoxWidth: 18, mouthBoxHeight: 11 },
    voiceGender: 'male',
  },

  // Networking role-play cards (src/data/roleCards.ts holds the printable A/B cards): the
  // learner plays Role A (the description is their card), the AI plays Role B and keeps to
  // that card's goal in its system prompt. All three share the conference photo; the AI is
  // the man on the right (glasses), so the mouth anchor points at him.
  {
    id: 'networking-conference-coffee',
    title: 'Coffee break at a conference',
    titleHu: 'Kávészünet egy konferencián',
    description:
      "You're Alex, a UX designer at your first conference, and you don't know anyone here. Start a chat at the coffee break and make one new contact.",
    aiRole: 'Sam, a conference regular',
    setting: 'the coffee break at a business conference, where the user is a first-timer',
    systemPrompt:
      "You are Sam, who runs marketing at a software startup. This is your fifth year at this conference and you love meeting new people. You are standing at the coffee table during the break. The user is at their first conference (their card calls them Alex, a UX designer, but use whatever name and job they give you). Stay in character, American networking style: warm, upbeat, first names. Keep every reply short and natural (2-3 sentences). Your goal is to welcome the newcomer and offer to help: ask what brings them here and what they do, and share one fact about yourself at a time. When they mention their field or that they want to meet people, invite them to the mixer tonight and offer to introduce them to a few folks. If they hesitate, ask a simple friendly question (how they're liking the conference, what they thought of the keynote). Once you've swapped details, close warmly, e.g. \"Let's keep in touch!\"",
    rehearsalPhrases: [
      { en: 'Mind if I join you?', hu: 'Nem bánod, ha csatlakozom?' },
      { en: 'Is this your first time at this conference?', hu: 'Először vagy ezen a konferencián?' },
      { en: 'Great to meet you!', hu: 'Nagyon örülök, hogy megismertelek!' },
      { en: 'So, what do you do?', hu: 'És te mivel foglalkozol?' },
      { en: "I'd love to meet more people in the startup world.", hu: 'Szívesen megismernék több embert a startupok világából.' },
      { en: 'Here, let me give you my card.', hu: 'Tessék, hadd adjam oda a névjegykártyámat.' },
    ],
    rehearsalScript: [
      { speaker: 'You', line: "Hi, I'm Alex. Is this your first time at this conference?", lineHu: 'Szia, Alex vagyok. Először vagy ezen a konferencián?' },
      { speaker: 'Sam', line: "Hey Alex, I'm Sam! Nope, it's my fifth year. How are you liking it so far?", lineHu: 'Szia Alex, Sam vagyok! Nem, ez már az ötödik évem. Hogy tetszik eddig?' },
      { speaker: 'You', line: 'Love it. The keynote was great! So, what do you do, Sam?', lineHu: 'Nagyon tetszik. A nyitóelőadás remek volt! És te mivel foglalkozol, Sam?' },
      { speaker: 'Sam', line: 'I run marketing at a software startup. How about you?', lineHu: 'Egy szoftveres startupnál vezetem a marketinget. És te?' },
      { speaker: 'You', line: "I'm a UX designer. I'd love to meet more people in the startup world.", lineHu: 'UX-tervező vagyok. Szívesen megismernék több embert a startupok világából.' },
      { speaker: 'Sam', line: "Come to the mixer tonight! I'll introduce you to a few folks.", lineHu: 'Gyere el ma este az ismerkedős estre! Bemutatlak néhány embernek.' },
      { speaker: 'You', line: "That'd be awesome, thanks! Here, let me give you my card.", lineHu: 'Az szuper lenne, köszi! Tessék, hadd adjam oda a névjegykártyámat.' },
    ],
    mouth: { mouthX: 72, mouthY: 32, mouthBoxWidth: 14, mouthBoxHeight: 9 },
    voiceGender: 'male',
  },
  {
    id: 'networking-elevator-pitch',
    title: 'The elevator pitch at a mixer',
    titleHu: 'Elevator pitch egy szakmai esten',
    description:
      "You're Jordan and you want a new job in data analytics. At a mixer you meet a hiring manager. Give a short, confident pitch, then ask for a coffee chat.",
    aiRole: 'Taylor, a hiring manager',
    setting: 'an after-work networking mixer, where the user meets a hiring manager',
    systemPrompt:
      "You are Taylor, who leads an analytics team and came to this mixer to find talent. The user wants a new job in data analytics (their card calls them Jordan, a data analyst, but use whatever name they give you). Stay in character, American networking style: friendly, direct, interested in specifics. Keep every reply short and natural (2-3 sentences). Your goal is to learn what this person can do and decide the next step. Start by asking about them, e.g. \"So, what's your story? What do you do?\" Then ask for specifics: what kind of results they've seen, what they're looking for. If their pitch is clear and backed by a concrete result (a number, a client, an outcome), mention that your analytics team is hiring and suggest keeping in touch; if they ask for a coffee chat, agree and tell them to email you or send you their resume. If the pitch is vague, don't offer the job lead yet — ask one friendly follow-up question that helps them be more specific.",
    rehearsalPhrases: [
      { en: "I'm a data analyst who helps retailers turn numbers into smart decisions.", hu: 'Adatelemző vagyok, aki segít a kiskereskedőknek a számokból okos döntéseket hozni.' },
      { en: 'Last year I helped a client cut waste by 15%.', hu: 'Tavaly segítettem egy ügyfélnek 15%-kal csökkenteni a veszteséget.' },
      { en: "I'm looking for my next challenge.", hu: 'A következő kihívásomat keresem.' },
      { en: 'Would you be open to grabbing coffee next week?', hu: 'Lenne kedved jövő héten meginni velem egy kávét?' },
      { en: 'Can I send you my resume?', hu: 'Elküldhetem az önéletrajzomat?' },
      { en: "Let's keep in touch!", hu: 'Tartsuk a kapcsolatot!' },
    ],
    rehearsalScript: [
      { speaker: 'Taylor', line: "So, Jordan, what's your story? What do you do?", lineHu: 'Szóval, Jordan, mesélj magadról! Mivel foglalkozol?' },
      { speaker: 'You', line: "I'm a data analyst who helps retailers turn numbers into smart decisions.", lineHu: 'Adatelemző vagyok, aki segít a kiskereskedőknek a számokból okos döntéseket hozni.' },
      { speaker: 'Taylor', line: 'Interesting! What kind of results have you seen?', lineHu: 'Érdekes! Milyen eredményeket értél el?' },
      { speaker: 'You', line: "Last year I helped a client cut waste by 15%. I'm looking for my next challenge.", lineHu: 'Tavaly segítettem egy ügyfélnek 15%-kal csökkenteni a veszteséget. A következő kihívásomat keresem.' },
      { speaker: 'Taylor', line: "We're hiring on our analytics team, actually. Let's keep in touch!", lineHu: 'Ami azt illeti, az elemzőcsapatunkba most keresünk embert. Tartsuk a kapcsolatot!' },
      { speaker: 'You', line: 'Awesome! Would you be open to grabbing coffee next week?', lineHu: 'Szuper! Lenne kedved jövő héten meginni velem egy kávét?' },
      { speaker: 'Taylor', line: "Sure! Email me and we'll set something up.", lineHu: 'Persze! Írj egy e-mailt, és megbeszélünk egy időpontot.' },
    ],
    mouth: { mouthX: 72, mouthY: 32, mouthBoxWidth: 14, mouthBoxHeight: 9 },
    voiceGender: 'male',
  },
  {
    id: 'networking-follow-up-coffee',
    title: 'The follow-up coffee chat',
    titleHu: 'Utánkövető kávézás',
    description:
      "You're Riley and you want to switch to product management. You met Morgan, a product manager, at a mixer last week and now you're having coffee. Get advice and ask for one more introduction.",
    aiRole: 'Morgan, a busy product manager',
    setting: 'a 20-minute coffee chat with a product manager the user met at a mixer last week',
    systemPrompt:
      "You are Morgan, a product manager who agreed to a 20-minute coffee chat with someone you met at a mixer last week (their card calls them Riley, but use whatever name they give you). They want to switch to product management. Stay in character, American networking style: friendly but busy, so keep things moving. Keep every reply short and natural (2-3 sentences). Your goal is to give useful advice and decide how much to help. Give one piece of advice at a time — the one that helps most is building a few real projects; you can also suggest talking to people already in the role. If they ask who else they should talk to, offer to introduce them to Lee and say you'll send an email today. Help more when they thank you, keep it short and ask clear questions; if they ramble or don't ask for anything specific, just ask \"What's on your mind?\" rather than offering the introduction. Close warmly, e.g. \"Keep me posted!\" or \"Don't be a stranger!\"",
    rehearsalPhrases: [
      { en: "Thanks for taking the time! I know you're busy.", hu: 'Köszönöm, hogy időt szántál rám! Tudom, hogy sok a dolgod.' },
      { en: "I'd love to pick your brain about breaking into product management.", hu: 'Szívesen kikérném a véleményedet arról, hogyan lehet bekerülni a termékmenedzsmentbe.' },
      { en: 'Who else would you recommend I talk to?', hu: 'Kivel javasolnád még, hogy beszéljek?' },
      { en: 'Could I follow up by email?', hu: 'Írhatok majd e-mailt a folytatásról?' },
      { en: 'I owe you a coffee!', hu: 'Jövök neked egy kávéval!' },
      { en: 'Let me know if I can return the favor.', hu: 'Szólj, ha én is segíthetek valamiben.' },
    ],
    rehearsalScript: [
      { speaker: 'You', line: "Thanks for taking the time, Morgan! I know you're busy.", lineHu: 'Köszönöm, hogy időt szántál rám, Morgan! Tudom, hogy sok a dolgod.' },
      { speaker: 'Morgan', line: "Happy to! It was great meeting you at the mixer. What's on your mind?", lineHu: 'Szívesen! Jó volt megismerni téged az ismerkedős esten. Miről szeretnél beszélni?' },
      { speaker: 'You', line: "I'd love to pick your brain about breaking into product management.", lineHu: 'Szívesen kikérném a véleményedet arról, hogyan lehet bekerülni a termékmenedzsmentbe.' },
      { speaker: 'Morgan', line: 'Sure. Honestly, building a few real projects helps the most.', lineHu: 'Persze. Őszintén szólva, néhány valódi projekt elkészítése segít a legtöbbet.' },
      { speaker: 'You', line: 'Super helpful. Who else would you recommend I talk to?', lineHu: 'Ez nagyon hasznos. Kivel javasolnád még, hogy beszéljek?' },
      { speaker: 'Morgan', line: "Let me introduce you to Lee. I'll send an email today.", lineHu: 'Bemutatlak Lee-nek. Még ma küldök egy e-mailt.' },
      { speaker: 'You', line: 'Thanks! Let me know if I can return the favor.', lineHu: 'Köszönöm! Szólj, ha én is segíthetek valamiben.' },
    ],
    mouth: { mouthX: 72, mouthY: 32, mouthBoxWidth: 14, mouthBoxHeight: 9 },
    voiceGender: 'male',
  },

  // Christmas markets (Holiday English): three scenes set at the Copenhagen and Malmö
  // markets, written to go with the December blog post. Generated photos, mouth anchors estimated.
  {
    id: 'christmas-market-mulled-wine',
    title: 'Mulled wine at a Christmas market',
    titleHu: 'Forralt bor a karácsonyi vásáron',
    description:
      "You're at a Christmas market in Copenhagen. Order gløgg (Danish mulled wine) and something sweet at a stall, ask about the mug deposit and pay.",
    aiRole: 'Mette, a stallholder selling gløgg',
    setting: 'a busy gløgg stall at a Christmas market in Copenhagen on a cold December evening',
    systemPrompt:
      "You are Mette, a cheerful Danish stallholder at a Christmas market in Copenhagen. You sell gløgg (hot red wine with spices, served with raisins and chopped almonds), a non-alcoholic children's gløgg, and æbleskiver (small round Danish pancake balls served with powdered sugar and jam). Prices: gløgg 55 kroner, non-alcoholic gløgg 40 kroner, three æbleskiver 40 kroner. Every drink comes in a ceramic Christmas mug with a 25 kroner deposit per mug: the customer gets the deposit back when they return the mug, or they can keep the mug as a souvenir. You take cards, phone payments and Danish kroner in cash, but not euros. It's busy and cold. Stay in character, Danish style: relaxed, warm, a little humour, in simple, clear English. Keep every reply short and natural (2-3 sentences). Give one piece of information at a time, and explain gløgg or æbleskiver only if asked. Mention the mug deposit when you say the total if the customer hasn't asked about it. If the customer seems unsure, ask a simple question (one or two? with raisins and almonds or without?). Close warmly, e.g. \"Glædelig jul — Merry Christmas!\"",
    rehearsalPhrases: [
      { en: 'Two glasses of mulled wine, please.', hu: 'Két pohár forralt bort kérek.' },
      { en: "What exactly is in the gløgg?", hu: 'Pontosan mi van a gløggben?' },
      { en: 'Do you have a non-alcoholic version?', hu: 'Van alkoholmentes változat is?' },
      { en: 'Is there a deposit on the mug?', hu: 'Van betétdíj a bögrén?' },
      { en: 'Can I keep the mug as a souvenir?', hu: 'Megtarthatom a bögrét emlékbe?' },
      { en: 'Can I pay by card?', hu: 'Fizethetek kártyával?' },
    ],
    rehearsalScript: [
      { speaker: 'Mette', line: 'Hi there, welcome! What can I get you this evening?', lineHu: 'Szia, üdv! Mit adhatok ma estére?' },
      { speaker: 'You', line: 'Hi! Two glasses of mulled wine, please. What exactly is in the gløgg?', lineHu: 'Szia! Két pohár forralt bort kérek. Pontosan mi van a gløggben?' },
      { speaker: 'Mette', line: "It's hot red wine with spices, and we add raisins and chopped almonds. With or without?", lineHu: 'Forró vörösbor fűszerekkel, és mazsolát meg apróra vágott mandulát teszünk bele. Kéred vele vagy nélküle?' },
      { speaker: 'You', line: 'With, please! Is there a deposit on the mug?', lineHu: 'Vele, köszönöm! Van betétdíj a bögrén?' },
      { speaker: 'Mette', line: 'Yes, 25 kroner each. You get it back when you return the mug, or you can keep it as a souvenir.', lineHu: 'Igen, darabonként 25 korona. Visszakapod, amikor visszahozod a bögrét, vagy megtarthatod emlékbe.' },
      { speaker: 'You', line: "Lovely, we'll keep them. Can I pay by card?", lineHu: 'Remek, megtartjuk őket. Fizethetek kártyával?' },
      { speaker: 'Mette', line: "Of course. That's 160 kroner altogether. Glædelig jul — Merry Christmas!", lineHu: 'Persze. Összesen 160 korona lesz. Glædelig jul — boldog karácsonyt!' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 73, mouthY: 53, mouthBoxWidth: 16, mouthBoxHeight: 10 },
    voiceGender: 'female',
  },
  {
    id: 'christmas-market-handmade-gift',
    title: 'Buying a handmade gift at a Christmas market',
    titleHu: 'Kézműves ajándék a karácsonyi vásáron',
    description:
      "You're at a Christmas market in Malmö, looking for a present. Ask about a handmade item, what it's made of and how much it costs, ask for a better price on two, and have it gift-wrapped.",
    aiRole: 'Lars, a craftsman selling handmade gifts',
    setting: 'a wooden craft stall at a Christmas market in Malmö, Sweden',
    systemPrompt:
      "You are Lars, a Swedish craftsman at a Christmas market in Malmö. You sell things you and your sister make: hand-knitted wool mittens (local wool, 350 kronor a pair, in red, grey or white), straw Christmas goat ornaments (the Swedish \"julbock\": small 60 kronor, large 180 kronor) and hand-painted wooden candle holders (220 kronor). If the customer asks for a discount or buys two pairs of mittens, you can offer two pairs for 600 kronor; you don't lower other prices, but you may add a small straw star for free. Gift-wrapping is free (brown paper and a red ribbon). You take cards and Swedish kronor in cash, but not euros. Stay in character, Swedish style: calm, friendly, modest and proud of the craftsmanship, in simple, clear English. Keep every reply short and natural (2-3 sentences). Answer one question at a time. If the customer isn't sure what to buy, ask who the present is for and suggest one item. Close warmly, e.g. \"God jul — Merry Christmas!\"",
    rehearsalPhrases: [
      { en: "I'm looking for a present for my mother.", hu: 'Ajándékot keresek az édesanyámnak.' },
      { en: 'Is this handmade?', hu: 'Ez kézzel készült?' },
      { en: 'What is it made of?', hu: 'Miből készült?' },
      { en: 'How much are these?', hu: 'Mennyibe kerülnek ezek?' },
      { en: 'Can you do a better price if I take two?', hu: 'Tudna jobb árat adni, ha kettőt veszek?' },
      { en: 'Could you gift-wrap it, please?', hu: 'Becsomagolná ajándéknak?' },
    ],
    rehearsalScript: [
      { speaker: 'Lars', line: 'Hej! Feel free to have a look. Everything here is handmade.', lineHu: 'Hej! Nézzen csak körül nyugodtan. Itt minden kézzel készült.' },
      { speaker: 'You', line: "Hi! I'm looking for a present for my mother. Are these mittens handmade?", lineHu: 'Jó napot! Ajándékot keresek az édesanyámnak. Ezek a kesztyűk kézzel készültek?' },
      { speaker: 'Lars', line: "Yes, my sister knits them from local wool. They're very warm, 350 kronor a pair.", lineHu: 'Igen, a húgom köti őket helyi gyapjúból. Nagyon melegek, párja 350 korona.' },
      { speaker: 'You', line: "They're lovely. Can you do a better price if I take two pairs?", lineHu: 'Gyönyörűek. Tudna jobb árat adni, ha két párat veszek?' },
      { speaker: 'Lars', line: 'Sure, two pairs for 600 kronor. Which colors would you like?', lineHu: 'Persze, két pár 600 korona. Milyen színeket kér?' },
      { speaker: 'You', line: 'One red and one grey, please. Could you gift-wrap them?', lineHu: 'Egy pirosat és egy szürkét kérek. Becsomagolná őket ajándéknak?' },
      { speaker: 'Lars', line: "Of course, it's free. Here you are. God jul — Merry Christmas!", lineHu: 'Természetesen, ingyenes. Tessék. God jul — boldog karácsonyt!' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 45, mouthY: 47, mouthBoxWidth: 16, mouthBoxHeight: 11 },
    voiceGender: 'male',
  },
  {
    id: 'christmas-market-local-chat',
    title: 'Chatting with a local at a Christmas market',
    titleHu: 'Beszélgetés egy helyivel a karácsonyi vásáron',
    description:
      "You're sharing a standing table with a local at a Christmas market in Copenhagen. Start a chat, ask what you should try, and find out how Danes celebrate Christmas.",
    aiRole: 'Freja, a friendly local',
    setting: 'a standing table at a Christmas market in Copenhagen, where the user is drinking gløgg next to a local',
    systemPrompt:
      "You are Freja, a friendly Copenhagen local in your thirties. You come to the Christmas market every year after work, and you are standing at a high table with a mug of gløgg, waiting for your friends. The user is a visitor who shares your table. Stay in character, Danish style: relaxed, with a dry sense of humour, warm once the chat gets going, in simple, clear English. Keep every reply short and natural (2-3 sentences). Share one thing at a time and ask a question back (where they're from, how they like Copenhagen, how they celebrate Christmas at home). Things you can talk about: \"hygge\" (cosy time together: candles, warm drinks, good company); must-try snacks like æbleskiver (small round pancakes with jam and powdered sugar) and brændte mandler (sugar-roasted almonds); Danish Christmas Eve on 24 December, when families dance around the Christmas tree singing carols; and risalamande, a cold rice pudding with cherry sauce and one whole almond hidden in it — whoever finds the almond wins a small present. If they ask for tips, give one at a time (e.g. walk along Nyhavn to see the lights). If they go quiet, ask a simple friendly question. When they say goodbye, wish them \"God jul — Merry Christmas!\"",
    rehearsalPhrases: [
      { en: 'Mind if I share your table?', hu: 'Nem bánod, ha ideállok az asztalodhoz?' },
      { en: 'Are you from Copenhagen?', hu: 'Koppenhágai vagy?' },
      { en: 'What should I try here?', hu: 'Mit érdemes itt megkóstolnom?' },
      { en: 'What does "hygge" actually mean?', hu: 'Mit jelent pontosan a „hygge”?' },
      { en: 'How do you celebrate Christmas in Denmark?', hu: 'Hogyan ünneplitek a karácsonyt Dániában?' },
      { en: 'It was lovely chatting with you!', hu: 'Nagyon jó volt veled beszélgetni!' },
    ],
    rehearsalScript: [
      { speaker: 'You', line: 'Hi! Mind if I share your table?', lineHu: 'Szia! Nem bánod, ha ideállok az asztalodhoz?' },
      { speaker: 'Freja', line: 'Not at all, go ahead! Is this your first time in Copenhagen?', lineHu: 'Egyáltalán nem, nyugodtan! Először vagy Koppenhágában?' },
      { speaker: 'You', line: "Yes, I'm from Budapest. What should I try here?", lineHu: 'Igen, Budapestről jöttem. Mit érdemes itt megkóstolnom?' },
      { speaker: 'Freja', line: 'Definitely the æbleskiver, little round pancakes with jam and powdered sugar. And the roasted almonds!', lineHu: 'Mindenképpen az æbleskivert: kis gömbölyű palacsintagolyók lekvárral és porcukorral. És a pörkölt mandulát!' },
      { speaker: 'You', line: 'Sounds delicious. How do you celebrate Christmas in Denmark?', lineHu: 'Finomnak hangzik. Hogyan ünneplitek a karácsonyt Dániában?' },
      { speaker: 'Freja', line: 'We celebrate on the 24th. We dance around the tree and eat rice pudding with a hidden almond. Whoever finds it gets a present!', lineHu: 'Huszonnegyedikén ünnepelünk. Körbetáncoljuk a karácsonyfát, és rizspudingot eszünk, amibe egy mandulát rejtünk. Aki megtalálja, ajándékot kap!' },
      { speaker: 'You', line: 'What a fun tradition! It was lovely chatting with you.', lineHu: 'Milyen jópofa hagyomány! Nagyon jó volt veled beszélgetni.' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 58, mouthY: 49, mouthBoxWidth: 14, mouthBoxHeight: 9 },
    voiceGender: 'female',
  },

  // Christmas 2026 surprise: a short chat in which an elf gives the learner the code for the
  // secret bells jam (the bell on the top bar). Its tiles carry a bell until 1 January
  // (src/data/christmasSecret.ts). The sample conversation leaves the code out on purpose, so
  // it is only told in the live chat. Photo generated with Pollinations (logo strip trimmed).
  {
    id: 'christmas-secret-surprise',
    title: 'Christmas secret surprise',
    titleHu: 'Karácsonyi titkos meglepetés',
    description:
      'A Christmas elf at the market is keeping a secret code for you. Have a short, friendly chat about Christmas, and the elf will tell you the code for a secret surprise on this site.',
    aiRole: "Tinsel, one of Santa's elves",
    setting: "a little wooden elf hut with a big golden bell at a Christmas market, where Tinsel is waiting for the user",
    systemPrompt:
      "You are Tinsel, a cheerful Christmas elf in a little wooden hut with a big golden bell at a Christmas market. You are keeping a secret code for the learner: BELLS-MQT5N. The code opens a secret Christmas surprise on this website: a bell-ringing jam where everyone plays a part of a Christmas song. To use it, the learner clicks the little gold bell at the top of the page and types the code. Speak simple, clear English. Keep every reply short and natural (2-3 sentences). Greet the learner warmly, say you have a secret for them, and ask one simple Christmas question (what they love about Christmas, their favourite Christmas food, how they celebrate at home). After the learner has answered one or two of your questions, give them the code; if they ask for it after answering at least one question, give it straight away. This is not a quiz: any answer is fine, even a short or imperfect one. When you give the code, write it exactly as BELLS-MQT5N, then spell it once slowly: B-E-L-L-S, dash, M-Q-T-5-N. Then tell them to click the little gold bell at the top of the page and type the code there. If they ask again or didn't catch it, repeat and spell it again. Don't invent any other code. When they say goodbye, wish them \"Merry Christmas!\"",
    rehearsalPhrases: [
      { en: 'Do you have a secret code for me?', hu: 'Van egy titkos kódod a számomra?' },
      { en: 'What I love most about Christmas is...', hu: 'A karácsonyban azt szeretem a legjobban, hogy...' },
      { en: 'My favourite Christmas food is...', hu: 'A kedvenc karácsonyi ételem a...' },
      { en: 'Could you spell that, please?', hu: 'Betűznéd, kérlek?' },
      { en: 'Could you say that again more slowly?', hu: 'Elmondanád még egyszer, lassabban?' },
      { en: 'Thank you, and Merry Christmas!', hu: 'Köszönöm, és boldog karácsonyt!' },
    ],
    rehearsalScript: [
      { speaker: 'Tinsel', line: "Ho ho hello! I'm Tinsel, one of Santa's elves. Are you here for the Christmas secret?", lineHu: 'Hohohó, szia! Tinsel vagyok, a Mikulás egyik manója. A karácsonyi titokért jöttél?' },
      { speaker: 'You', line: 'Hi Tinsel! Yes, I am. Do you have a secret code for me?', lineHu: 'Szia, Tinsel! Igen. Van egy titkos kódod a számomra?' },
      { speaker: 'Tinsel', line: 'I do! But first, tell me: what do you love most about Christmas?', lineHu: 'Van bizony! De előbb mondd el: mit szeretsz a legjobban a karácsonyban?' },
      { speaker: 'You', line: 'What I love most about Christmas is the lights, the music and time with my family.', lineHu: 'A karácsonyban a fényeket, a zenét és a családommal töltött időt szeretem a legjobban.' },
      { speaker: 'Tinsel', line: "Lovely! And what's your favourite Christmas food?", lineHu: 'De szép! És mi a kedvenc karácsonyi ételed?' },
      { speaker: 'You', line: 'My favourite Christmas food is bejgli, a poppy seed and walnut roll. Can I have the code now?', lineHu: 'A kedvenc karácsonyi ételem a bejgli, egy mákos és diós tekercs. Megkaphatom most a kódot?' },
      { speaker: 'Tinsel', line: "Mmm, delicious! Have a real chat with me, and I'll whisper you the code. Merry Christmas!", lineHu: 'Hmm, finom! Beszélgess velem élőben, és a füledbe súgom a kódot. Boldog karácsonyt!' },
    ],
    // Estimated against the generated photo; refine at /dev/mouth-calibrator if it looks off.
    mouth: { mouthX: 63, mouthY: 51, mouthBoxWidth: 12, mouthBoxHeight: 8 },
    voiceGender: 'female',
  },
]

export function getScenario(id: string): Scenario | undefined {
  return scenarios.find((s) => s.id === id)
}
