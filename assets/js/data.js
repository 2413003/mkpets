// MK Pets settings. Most changes to the site happen in this file.

// REQUESTS
// 'formsubmit' = "Send request" sends it from the page to the MK contact address through FormSubmit (formsubmit.co), which emails it on. It is free and
// has no account. The first request makes FormSubmit send an "Activate Form" link, and it holds requests until that is clicked.
// Blank = the page writes an email for the person to send themselves, which is also what happens if a request can't be sent.
// Or paste a form service address (Formspree, a Supabase function...) and requests post there instead, as JSON:
// subject, email, message.
export const requestUrl = 'formsubmit';

// PRICE
// One price for everything: an hour's group walk, 30 minutes alone, a 30-minute visit or a puppy class.
// SHARE is the part of it that goes to the neighbour who does the work. SECOND is what a second dog on the same walk costs, as a part of the price.
// Prices never show on the homepage. They appear once someone opens a service, beside the button.
export const PRICE = 13, SHARE = 10, SECOND = 0.5;

// SERVICES, in the order they appear for each kind of pet. Remove one here to take it off the site.
// Not offered yet, but ready to add back: groom, night (overnight care) and taxi.
export const FOR = { dog: ['walk', 'home', 'train', 'vets'], cat: ['home', 'vets'], rabbit: ['home', 'vets'], other: ['home', 'vets'] };

// n name · a how the headline puts it · c page colour · up how far to lift the picture on a phone, in pixels
export const KIND = {
  dog: { n: 'Dog', a: 'your dog', c: '#dff23a', up: 34, alt: 'A brown and white dog sitting behind a white food bowl' },
  cat: { n: 'Cat', a: 'your cat', c: '#ff9d8c', alt: 'A grey tabby cat sitting behind a white food bowl' },
  rabbit: { n: 'Rabbit', a: 'your rabbit', c: '#ff9440', alt: 'A grey and white rabbit sitting behind a white bowl of hay' },
  other: { n: 'Other', a: 'your pet', c: '#8fd0ff', up: 44, alt: 'A guinea pig sitting behind a white bowl of hay' }
};

const day = { id: 'day', t: 'date', q: 'Which day?', k: 'Day' }, time = { id: 'time', t: 'many', q: 'What time suits you?', k: 'Time', o: ['Morning', 'Midday', 'Afternoon', 'Evening'] };
const size = { id: 'size', t: 'one', q: 'What size?', o: ['Small', 'Medium', 'Large'], only: 'dog', pet: true };

// n name · s the line under it on the homepage · b its button · d what it is, at the top of its form · u what £13 buys, as in "£13 a walk" · v the verb in "Walk Biscuit" · e how the request email says it · c colour
// f what we ask: q the question, k its short name in the email, o the choices, t the kind of answer, tip a line shown once that choice is picked
// not: choices to hide, as not: ['walk', 'An hour in a group', ['Sat', 'Sun']] hides the weekend for group walks
export const SERVICE = {
  walk: { n: 'Walks', s: 'An hour out with the neighbours’ dogs', b: 'Book a walk', u: 'a walk', v: 'Walk', e: 'walks', c: '#c9efad', f: [
    { id: 'walk', t: 'one', q: 'Which walk?', k: 'Walk', o: ['An hour in a group', '30 minutes alone'], tip: {
      'An hour in a group': 'Up to four local dogs, between 10 and 3. Starts when three have joined. Until then, walks are 30 minutes alone.', '30 minutes alone': 'Any day, weekends too.' } },
    { id: 'days', t: 'many', q: 'Which days each week?', k: 'Days', o: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], not: ['walk', 'An hour in a group', ['Sat', 'Sun']] },
    { id: 'time', t: 'many', q: 'What time suits you?', k: 'Time', o: ['Morning', 'Midday', 'Afternoon'] }, size] },
  groom: { n: 'Grooming', s: { dog: 'Bath, trim and nails', cat: 'Brushing and nails', rabbit: 'Brushing and nails', other: 'Brushing and nails' }, b: 'Book a groom', v: 'Groom', e: 'grooming', c: '#a9dcff', f: [
    { id: 'what', t: 'many', q: 'What’s needed?', k: 'Needs', o: { dog: ['Full groom', 'Bath and brush', 'Nails'], cat: ['Brushing', 'Nails'], rabbit: ['Brushing', 'Nails'], other: ['Brushing', 'Nails'] } }, size, day, time] },
  train: { n: 'Puppy class', s: 'Good habits from the start', b: 'Book a place', d: 'Six classes, an hour each, with up to eight puppies.', u: 'a class', v: 'Teach', e: 'a place in a puppy class', c: '#ffc9a3', f: [
    { id: 'age', t: 'one', q: 'How old is your puppy?', k: 'Age', o: ['Under 3 months', '3 to 6 months'] },
    { id: 'when', t: 'many', q: 'When suits you?', k: 'Time', o: ['Weekday evenings', 'Weekends'] }] },
  home: { n: 'Home visits', s: 'A familiar face while you’re away', b: 'Book a visit', d: '30 minutes each time, for up to three pets.', u: 'a visit', v: 'Visit', e: 'home visits', c: '#ffe07a', f: [
    { id: 'visits', t: 'one', q: 'Visits a day', o: ['1', '2', '3'] },
    { id: 'from', t: 'date', q: 'First day' }, { id: 'to', t: 'date', q: 'Last day', after: 'from' }] },
  night: { n: 'Overnight care', s: 'A sitter stays at your home', b: 'Book a stay', v: 'Stay with', e: 'overnight care', c: '#2c2a6e', dark: true, f: [
    { id: 'from', t: 'date', q: 'First night' }, { id: 'to', t: 'date', q: 'Last night', after: 'from' }] },
  taxi: { n: 'Pet taxi', s: 'To the vet and back', b: 'Book a ride', v: 'Drive', e: 'a pet taxi', c: '#d3c8ff', f: [
    { id: 'to', t: 'text', q: 'Where to?', k: 'To', p: 'Vet, groomer, a friend' },
    { id: 'way', t: 'one', q: 'There and back?', k: 'Trip', o: ['There and back', 'One way'] }, day, { id: 'at', t: 'time', q: 'Pick-up time' }, size] },
  vets: { n: 'Vets', s: 'Near you, day or night', b: 'Find a vet', c: '#c2efe1' }
};

// What goes with the price, at the foot of each form.
export const TERMS = {
  walk: ['Same price every day, Christmas included.', 'Pay on Fridays for the walks you had.', 'Free to cancel until 6pm the day before.', `£${SHARE} of every £${PRICE} goes to your neighbour.`],
  home: ['Same price every day, Christmas included.', 'Pay on Fridays for the visits you had.', 'Free to cancel until 6pm the day before.', `£${SHARE} of every £${PRICE} goes to your neighbour.`],
  train: [`£${SHARE} of every £${PRICE} goes to the trainer.`]
};

// EMERGENCIES, checked 21 December 2026 on each service's own website.
// Vets Now's own page gives 01908 590944. The RCVS register and Milton Keynes Veterinary Group give 01908 509500.
export const OOH = { n: 'Vets Now', w: 'Walnut Tree, MK7 7AN', p: '01908 590944', u: 'https://www.vets-now.com/find-an-emergency-vet/milton-keynes/' };
export const POISON = { n: 'Animal PoisonLine', p: '01202 509000', cost: '£35 to £45 a call' };
export const WARDEN = { found: '03444 828320', lost: 'https://lostdogsuk.co.uk/lost-dogs/' };

// VETS, from the Royal College of Veterinary Surgeons' register, checked 21 December 2026 (Stony Stratford from its own website).
// n name · a area · i where inside · z postcode · p phone · c metres east and north of the centre of the map
export const VETS = [
  { n: 'Vets4Pets', a: 'Rooksley', i: 'inside Pets at Home', z: 'MK13 8PU', p: '01908 309404', c: [-2209, 1168] },
  { n: 'Midsummer Veterinary Group', a: 'Stantonbury', z: 'MK14 6DT', p: '01908 321115', c: [-1645, 3240] },
  { n: 'The Pet Practice', a: 'Oakgrove', z: 'MK10 9SU', p: '01908 605985', c: [2161, 935] },
  { n: 'Milton Keynes Veterinary Group', a: 'Willen', z: 'MK15 9JL', p: '01908 669111', c: [904, 3581] },
  { n: 'Community Pet Clinic', a: 'Westcroft', i: 'inside Jollyes', z: 'MK4 4DD', p: '01908 503744', c: [-3293, -2917] },
  { n: 'Vets4Pets', a: 'Bletchley', i: 'inside Pets at Home', z: 'MK1 1BN', p: '01908 377113', c: [1521, -3091] },
  { n: 'Midsummer Veterinary Group', a: 'Oxley Park', z: 'MK4 4TJ', p: '01908 749300', c: [-3996, -2672] },
  { n: 'Milton Keynes Veterinary Group', a: 'Whaddon Way, Bletchley', z: 'MK3 7DF', p: '01908 274240', c: [-543, -3893] },
  { n: 'Milton Keynes Veterinary Group', a: 'Walnut Tree', z: 'MK7 7AN', p: '01908 397777', c: [3873, -810] },
  { n: 'Willow Veterinary Centres', a: 'Newport Pagnell', z: 'MK16 0DF', p: '01908 610982', c: [1540, 5633] },
  { n: 'Jed and Friends', a: 'Bletchley', z: 'MK1 1BA', p: '01908 538141', c: [2152, -3176] },
  { n: 'Astonlee Veterinary Centre', a: 'Newport Pagnell', z: 'MK16 9BA', p: '01908 611637', c: [2180, 5912] },
  { n: 'Milton Keynes Veterinary Group', a: 'Stoke Road, Bletchley', z: 'MK2 3AB', p: '01908 372318', c: [1912, -4818] },
  { n: 'Milton Keynes Veterinary Group', a: 'Stony Stratford', z: 'MK11 1AQ', p: '01908 563261', c: [-7389, 2837] },
  { n: 'Greensands Veterinary Centre', a: 'Woburn Sands', z: 'MK17 8SH', p: '01908 282101', c: [6621, -1434] }
];

// Where people live in Milton Keynes: metres east and north of the centre of the map, used to list the nearest vets first.
// Area data © OpenStreetMap contributors (openstreetmap.org/copyright).
export const AREAS = {
  'Ashland': [1418, -1825], 'Bancroft': [-2965, 2492], 'Beanhill': [575, -1558], 'Blakelands': [445, 4750],
  'Bletchley': [1055, -4127], 'Blue Bridge': [-3390, 3093], 'Bolbeck Park': [651, 3671],
  'Bow Brickhill': [4657, -3226], 'Bradville': [-2226, 3059], 'Bradwell': [-2561, 1913],
  'Bradwell Common': [-1596, 1491], 'Brooklands': [5041, 1402], 'Broughton': [3616, 1446],
  'Broughton Gate': [4116, 1658], 'Browns Wood': [4335, -1891], 'Caldecotte': [3356, -2581],
  'Campbell Park': [445, 1780], 'Central Milton Keynes': [-411, 1268], 'Coffee Hall': [171, -801],
  'Conniburrow': [-794, 2058], 'Crownhill': [-3767, -434], 'Downhead Park': [685, 2881], 'Downs Barn': [62, 2414],
  'Eagle Farm': [6369, 423], 'Eaglestone': [651, -211], 'Eaton Leys': [2904, -4684],
  'Emerson Valley': [-1897, -3037], 'Fairfields': [-6095, 1502], 'Far Bletchley': [-1096, -3738],
  'Fenny Stratford': [2192, -3682], 'Fishermead': [130, 556], 'Fullers Slade': [-5808, 2014],
  'Furzton': [-1322, -2225], 'Galley Hill': [-6219, 2436], 'Giffard Park': [-199, 4928], 'Glebe Farm': [5178, 44],
  'Grange Farm': [-4178, -957], 'Great Holm': [-3055, 467], 'Great Linford': [-822, 4483],
  'Green Park': [1349, 5307], 'Greenleys': [-5075, 2403], 'Hazeley': [-4520, -1202], 'Heelands': [-1870, 2169],
  'Hodge Lea': [-4315, 2080], 'Kents Hill': [3452, -245], 'Kingsmead': [-3993, -3538], 'Kingston': [4465, 668],
  'Lakes Estate': [1527, -5685], 'Loughton': [-2335, -245], 'Medbourne': [-3883, -1435], 'Middleton': [2897, 1302],
  'Monkston': [3260, 512], 'Monkston Park': [2404, 256], 'Neath Hill': [-240, 3115], 'Netherfield': [1157, -1135],
  'New Bradwell': [-2972, 3738], 'Newlands': [1171, 2003], 'Newport Pagnell': [1664, 6108],
  'Newton Leys': [671, -6441], 'Oakgrove': [2150, 957], 'Oakhill': [-4301, -1647], 'Oakridge Park': [-1740, 4406],
  'Old Bletchley': [110, -3727], 'Old Farm Park': [4849, -1780], 'Oldbrook': [-527, -67],
  'Oxley Park': [-4089, -2447], 'Peartree Bridge': [1096, 334], 'Pennyland': [301, 3393],
  'Poets Estate': [192, 6397], 'Redhouse Park': [-219, 5529], 'Rooksley': [-2198, 1146],
  'Shenley Brook End': [-2664, -2281], 'Shenley Church End': [-3048, -801], 'Shenley Lodge': [-1952, -1546],
  'Shenley Wood': [-3322, -1713], 'Simpson': [2178, -1535], 'Springfield': [863, 990],
  'Stacey Bushes': [-3774, 2359], 'Stantonbury': [-1363, 3593], 'Stony Stratford': [-7164, 2815],
  'Tattenhoe': [-2733, -3816], 'Tattenhoe Park': [-3452, -4350], 'Tickford End': [2438, 5907],
  'Tinkers Bridge': [1746, -1257], 'Two Mile Ash': [-3657, 1012], 'Walnut Tree': [3828, -1324],
  'Walton': [2945, -1335], 'Walton Park': [3212, -1836], 'Water Eaton': [1788, -4750], 'Wavendon': [5048, -679],
  'Wavendon Gate': [4424, -912], 'Westcroft': [-3404, -2993], 'Whitehouse': [-4883, 11], 'Willen': [1918, 3660],
  'Woburn Sands': [6897, -2169], 'Wolverton': [-4376, 3271], 'Wolverton Mill': [-5938, 3015],
  'Woolstone': [1370, 1190], 'Woughton Park': [1822, -923], 'Woughton on the Green': [1678, -122]
};
