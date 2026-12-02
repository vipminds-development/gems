// The Get Involved catalogue: the 17 UN Sustainable Development Goals, two
// projects each, every one carried out by a local organisation on the ground.
//
// Defined once for the browser and the server. The page draws its cards from
// this, and /api/selections prices a selection from it — never from figures the
// browser sends — so a total in an email is always one this file would produce.
//
// Per project: `id` is stable (selections are stored by it), `p` is the
// approximate price per item in USD, `u` the unit it is counted in, `w` where
// the work happens, and `g` the local organisation(s) doing it.

export const SDGS = [
  { n: 1, c: '#E5243B', name: 'No Poverty', prob: 'Close to 700 million people live on about $2 a day, with nothing saved for the next emergency.', items: [
    { id: '1-0', t: 'The Savings Tin', d: 'A lockable savings tin with a first deposit inside, for 1 family', p: 15, u: 'family', w: 'East Africa', g: 'Spirit in Action' },
    { id: '1-1', t: 'The Morning Milk', d: 'Goat’s milk for 1 hungry child for a month', p: 12, u: 'child', w: 'Sudan', g: 'Kids for Kids' },
  ] },
  { n: 2, c: '#DDA63A', name: 'Zero Hunger', prob: 'More than 730 million people go hungry. Many children come to school with an empty stomach.', items: [
    { id: '2-0', t: 'The School Kitchen', d: 'Hot school meals for 1 child for a month', p: 10, u: 'child', w: 'Nigeria', g: 'CAHLIN' },
    { id: '2-1', t: 'The Family Basket', d: '1 week of emergency food for a family facing famine', p: 15, u: 'family', w: 'Sudan', g: 'SAPA – Sudanese American Physicians Association' },
  ] },
  { n: 3, c: '#4C9F38', name: 'Good Health and Well-being', prob: 'Almost 800 women die every day from causes we know how to prevent.', items: [
    { id: '3-0', t: 'The First Photograph', d: 'A safe-birth kit and a framed first photo, for 1 mother', p: 25, u: 'mother', w: 'Nigeria · Mexico', g: 'HelpMum · Mujeres Aliadas' },
    { id: '3-1', t: 'The Night Shield', d: 'A mosquito net that protects a family from malaria', p: 10, u: 'family', w: 'Angola', g: 'Doctors with Africa CUAMM' },
  ] },
  { n: 4, c: '#C5192D', name: 'Quality Education', prob: '251 million children are out of school, and many who attend have never held a book.', items: [
    { id: '4-0', t: 'The Library', d: '5 books for a school library that has none', p: 20, u: 'set of books', w: 'Uganda', g: 'CIYOTA' },
    { id: '4-1', t: 'The Classroom in a Bag', d: 'An emergency school kit for 1 child who fled war', p: 15, u: 'child', w: 'Sudan', g: 'Kids for Kids' },
  ] },
  { n: 5, c: '#FF3A21', name: 'Gender Equality', prob: 'About 12 million girls are married as children every year.', items: [
    { id: '5-0', t: 'The Fresh Start', d: 'A new-start kit for 1 girl who escaped child marriage', p: 30, u: 'girl', w: 'Tanzania', g: 'Hope for Girls & Women' },
    { id: '5-1', t: 'Her Dignity', d: 'A dignity kit for 1 woman in a displacement camp', p: 25, u: 'woman', w: 'Sudan', g: 'Zenab for Women in Development' },
  ] },
  { n: 6, c: '#26BDE2', name: 'Clean Water and Sanitation', prob: '2.2 billion people have no safe drinking water. Cholera can kill a child within hours.', items: [
    { id: '6-0', t: 'The Straw That Saves', d: 'A filter bottle that makes water safe, for 1 child', p: 20, u: 'child', w: 'DR Congo', g: 'COJESKI DR Congo' },
    { id: '6-1', t: 'The Clean Cup', d: 'Cholera protection for 1 family: water tablets and rehydration salts', p: 10, u: 'family', w: 'Sudan', g: 'SAPA – Sudanese American Physicians Association' },
  ] },
  { n: 7, c: '#FCC30B', name: 'Affordable and Clean Energy', prob: 'Many clinics have no reliable electricity. Babies are born by candlelight.', items: [
    { id: '7-0', t: 'The Light at Birth', d: '1 share of solar power for a maternity clinic', p: 25, u: 'share', w: 'Nigeria', g: 'We Care Solar' },
    { id: '7-1', t: 'Vaccines by Sunlight', d: '1 share of a solar fridge that keeps vaccines cold', p: 25, u: 'share', w: 'Uganda', g: 'Innovation: Africa' },
  ] },
  { n: 8, c: '#A21942', name: 'Decent Work and Economic Growth', prob: 'Around 50 million people are trapped in modern slavery.', items: [
    { id: '8-0', t: 'Her Own Trade', d: 'Starter work tools for 1 survivor of slavery', p: 30, u: 'person', w: 'India', g: 'Odanadi Seva Trust' },
    { id: '8-1', t: 'Hands That Rebuild', d: 'Work tools for 1 woman who lost everything to war', p: 30, u: 'woman', w: 'Sudan', g: 'Zenab for Women in Development' },
  ] },
  { n: 9, c: '#FD6925', name: 'Industry, Innovation and Infrastructure', prob: 'For millions, a river cuts a village off from its school and clinic whenever the rains come.', items: [
    { id: '9-0', t: 'The Bridge That Wasn’t There', d: '1 plank of a footbridge for a cut-off village', p: 20, u: 'plank', w: 'Rwanda', g: 'Bridges to Prosperity' },
    { id: '9-1', t: 'The Call for Help', d: 'A solar charger so a village health worker can always call for help', p: 25, u: 'charger', w: 'Liberia', g: 'Last Mile Health' },
  ] },
  { n: 10, c: '#DD1367', name: 'Reduced Inequalities', prob: 'A record 122 million people have been forced to flee their homes.', items: [
    { id: '10-0', t: 'Something to Hold', d: 'A welcome kit and a soft toy for 1 refugee family', p: 30, u: 'family', w: 'Uganda', g: 'Hope & Haven for Refugees' },
    { id: '10-1', t: 'Wheels of Freedom', d: '1 share of a wheelchair for a disabled person in a refugee camp (4 shares = 1 wheelchair)', p: 20, u: 'share', w: 'Uganda', g: 'Walkabout Foundation' },
  ] },
  { n: 11, c: '#FD9D24', name: 'Sustainable Cities and Communities', prob: 'About 1.1 billion people live in slums with no address, where no ambulance can find them.', items: [
    { id: '11-0', t: 'A Number on the Door', d: 'A house number and a registered address for 1 home', p: 10, u: 'home', w: 'Angola', g: 'Development Workshop Angola' },
    { id: '11-1', t: 'A Roof After the Flood', d: 'Emergency shelter for 1 family after a flood', p: 25, u: 'family', w: 'Pakistan', g: 'ShelterBox' },
  ] },
  { n: 12, c: '#BF8B2E', name: 'Responsible Consumption and Production', prob: 'Tripoli’s streets are drowning in waste, and children grow up playing in it.', items: [
    { id: '12-0', t: 'The Recycling Rangers', d: 'A recycling ranger kit for 1 child', p: 15, u: 'child', w: 'Lebanon', g: 'Tripoli Recycling Initiative' },
    { id: '12-1', t: 'Nothing Wasted', d: 'Surplus food rescued and given to 1 hungry family', p: 10, u: 'family', w: 'Lebanon', g: 'FoodBlessed' },
  ] },
  { n: 13, c: '#3F7E44', name: 'Climate Action', prob: 'Around 2 billion people cook over open fires that fill homes with smoke and strip the forests.', items: [
    { id: '13-0', t: 'The Clean Stove', d: 'A clean cookstove that burns far less wood, for 1 family', p: 20, u: 'family', w: 'Uganda', g: 'UGASTOVE' },
    { id: '13-1', t: 'Seeds Against Drought', d: 'Drought-resistant seeds for 1 farming family', p: 15, u: 'family', w: 'Angola', g: 'ADRA – Action for Rural Development and the Environment' },
  ] },
  { n: 14, c: '#0A97D9', name: 'Life Below Water', prob: '6 of the 7 sea-turtle species are threatened with extinction.', items: [
    { id: '14-0', t: 'The Hatchery', d: 'Protection for 1 turtle nest for a full season', p: 15, u: 'nest', w: 'Kenya', g: 'Local Ocean Conservation' },
    { id: '14-1', t: 'The Turtle Hospital', d: '1 week of care for an injured sea turtle', p: 20, u: 'week', w: 'Kenya', g: 'Local Ocean Conservation' },
  ] },
  { n: 15, c: '#56C02B', name: 'Life on Land', prob: 'The pangolin is the most trafficked mammal on earth.', items: [
    { id: '15-0', t: 'The Orphan’s Bottle', d: '1 week of milk and care for an orphaned animal', p: 20, u: 'week', w: 'Zimbabwe · Cameroon', g: 'Tikki Hywood Foundation · Ape Action Africa' },
    { id: '15-1', t: 'Boots for the Rangers', d: 'Boots for 1 ranger protecting wildlife from poachers', p: 30, u: 'ranger', w: 'Zimbabwe', g: 'Akashinga' },
  ] },
  { n: 16, c: '#00689D', name: 'Peace, Justice and Strong Institutions', prob: 'Tens of thousands of children are taken by armed groups.', items: [
    { id: '16-0', t: 'The Start-Over Kit', d: 'Tools to start over for 1 former child soldier', p: 30, u: 'person', w: 'Uganda', g: 'Grassroots Reconciliation Group' },
    { id: '16-1', t: 'A Name on Paper', d: 'A birth certificate, so 1 child can get aid and go to school', p: 10, u: 'child', w: 'Kenya', g: 'Haki na Sheria Initiative' },
  ] },
  { n: 17, c: '#19486A', name: 'Partnerships for the Goals', prob: 'Sudan is the world’s worst humanitarian crisis: 825,000 young children face severe malnutrition this year.', items: [
    { id: '17-0', t: 'One Story, Sixteen Hands', d: '1 week of life-saving peanut paste for a starving child', p: 10, u: 'week', w: 'Sudan', g: 'SAPA · Kids for Kids' },
    { id: '17-1', t: 'Soap and Hope', d: 'A hygiene kit for 1 displaced family', p: 25, u: 'family', w: 'Sudan', g: 'Kids for Kids' },
  ] },
];

/** Every project by id, with its goal attached. */
export const PROJECTS = Object.fromEntries(
  SDGS.flatMap((s) => s.items.map((i) => [i.id, { ...i, sdg: s }]))
);

/** Most of any one project a single selection may hold. */
export const MAX_QTY = 999;

export const money = (n) => '$' + Number(n || 0).toLocaleString('en-US');

const PLURALS = {
  family: 'families',
  'set of books': 'sets of books',
  child: 'children',
  woman: 'women',
  person: 'people',
};

export function plural(unit, qty) {
  return qty === 1 ? unit : PLURALS[unit] || unit + 's';
}

/**
 * A cart ({ projectId: qty }) priced against the catalogue, in catalogue order.
 * Unknown ids and non-positive quantities are dropped; quantities are capped.
 */
export function priceSelection(cart) {
  const lines = [];
  for (const s of SDGS) {
    for (const i of s.items) {
      const q = Math.min(MAX_QTY, Math.floor(Number(cart?.[i.id]) || 0));
      if (q > 0) {
        lines.push({
          id: i.id,
          sdg: s.n,
          color: s.c,
          goal: s.name,
          name: i.t,
          description: i.d,
          country: i.w,
          organisation: i.g,
          unit: i.u,
          price: i.p,
          qty: q,
          subtotal: i.p * q,
        });
      }
    }
  }
  return {
    lines,
    items: lines.reduce((a, l) => a + l.qty, 0),
    goals: new Set(lines.map((l) => l.sdg)).size,
    total: lines.reduce((a, l) => a + l.subtotal, 0),
  };
}
