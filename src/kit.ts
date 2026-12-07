export type Hazard = "flood" | "earthquake" | "storm" | "wildfire" | "heat" | "outage";

export interface Household {
  adults: number;
  seniors: number;
  children: number;
  infants: number;
  pets: number;
  days: 3 | 7 | 14;
  hazards: Hazard[];
  needs: Need[];
}

export type Need = "medication" | "mobility" | "glasses" | "insulin" | "oxygen";

export interface Item {
  id: string;
  text: string;
  /** Quantity or detail worked out for this household. */
  qty?: string;
  note?: string;
}

export interface Section {
  id: string;
  title: string;
  items: Item[];
}

export const HAZARDS: { id: Hazard; label: string; hint: string }[] = [
  { id: "flood", label: "Flood", hint: "River, flash or coastal flooding" },
  { id: "earthquake", label: "Earthquake", hint: "Shaking, aftershocks, damaged buildings" },
  { id: "storm", label: "Cyclone or storm", hint: "Hurricanes, typhoons, severe wind" },
  { id: "wildfire", label: "Wildfire", hint: "Smoke and fast evacuation" },
  { id: "heat", label: "Extreme heat", hint: "Heatwaves and drought" },
  { id: "outage", label: "Power cuts", hint: "Long or repeated blackouts" },
];

export const NEEDS: { id: Need; label: string }[] = [
  { id: "medication", label: "Regular medication" },
  { id: "insulin", label: "Insulin or cold-chain medicine" },
  { id: "mobility", label: "Mobility aid" },
  { id: "glasses", label: "Glasses, hearing aids or dentures" },
  { id: "oxygen", label: "Powered medical equipment" },
];

const WATER_L: Record<"adults" | "seniors" | "children" | "infants", number> = { adults: 4, seniors: 4, children: 3, infants: 2 };
const KCAL: Record<"adults" | "seniors" | "children", number> = { adults: 2100, seniors: 1800, children: 1500 };

const n = (v: number) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const fmt = (v: number) => Math.round(v).toLocaleString();

export function people(h: Household): number {
  return n(h.adults) + n(h.seniors) + n(h.children) + n(h.infants);
}

export function waterLitres(h: Household): number {
  const perDay =
    n(h.adults) * WATER_L.adults +
    n(h.seniors) * WATER_L.seniors +
    n(h.children) * WATER_L.children +
    n(h.infants) * WATER_L.infants +
    n(h.pets) * 1;
  const heat = h.hazards.includes("heat") ? 1.5 : 1;
  return perDay * h.days * heat;
}

export function foodKcal(h: Household): number {
  const perDay = n(h.adults) * KCAL.adults + n(h.seniors) * KCAL.seniors + n(h.children) * KCAL.children;
  return perDay * h.days;
}

export function buildKit(h: Household): Section[] {
  const total = people(h);
  const days = h.days;
  const sections: Section[] = [];
  const has = (x: Hazard) => h.hazards.includes(x);
  const need = (x: Need) => h.needs.includes(x);

  if (total === 0) return sections;

  const water = waterLitres(h);
  sections.push({
    id: "water",
    title: "Water",
    items: [
      {
        id: "water-store",
        text: "Stored drinking water",
        qty: `${fmt(water)} litres (${days} days)`,
        note: `Sealed bottles or clean food-grade containers. Replace every 6 months.${has("heat") ? " Includes 50% extra for hot weather." : ""}`,
      },
      { id: "water-treat", text: "Way to purify extra water", qty: "1 set", note: "Unscented bleach (8 drops per litre), purification tablets or a portable filter." },
      { id: "water-containers", text: "Spare containers with lids", qty: `${Math.max(2, Math.ceil(water / 20))}` },
    ],
  });

  const kcal = foodKcal(h);
  const food: Item[] = [
    { id: "food-main", text: "Ready-to-eat food that needs no cooking", qty: `about ${fmt(kcal)} kcal in total`, note: "Tinned fish and beans, nuts, dried fruit, biscuits, peanut butter. Check dates twice a year." },
    { id: "food-opener", text: "Manual can opener and eating utensils", qty: "1 set" },
    { id: "food-stove", text: "Small camping stove with fuel, used only outdoors", qty: "optional" },
  ];
  if (n(h.infants) > 0) {
    food.push({ id: "food-infant", text: "Infant formula or baby food, bottles, spare nappies", qty: `${days + 3} days for ${n(h.infants)} infant${n(h.infants) > 1 ? "s" : ""}`, note: "If breastfeeding, keep a clean cup and spoon and extra water for yourself." });
  }
  sections.push({ id: "food", title: "Food", items: food });

  const health: Item[] = [
    { id: "health-kit", text: "First-aid kit", qty: "1", note: "Plasters, bandages, antiseptic, gloves, scissors, tweezers, pain relief, oral rehydration salts." },
    { id: "health-masks", text: "Face masks", qty: `${total * 2}`, note: "N95 or equivalent if smoke or dust is likely." },
    { id: "health-hygiene", text: "Soap, hand sanitiser, toilet paper, bin bags, sanitary items", qty: "1 set" },
  ];
  if (need("medication")) health.push({ id: "need-meds", text: "Regular medication and a written list of doses", qty: `${days + 7} days`, note: "Ask your pharmacist about keeping a spare supply." });
  if (need("insulin")) health.push({ id: "need-insulin", text: "Insulin or other cold-chain medicine, with a cool bag and ice packs", qty: `${days + 7} days`, note: "Plan what you will do if refrigeration fails. Ask your doctor." });
  if (need("glasses")) health.push({ id: "need-glasses", text: "Spare glasses, hearing-aid batteries, denture supplies", qty: "1 set" });
  if (need("mobility")) health.push({ id: "need-mobility", text: "Backup mobility aid or a plan for being carried or evacuated", qty: "1", note: "Agree in advance who will help, and tell neighbours." });
  if (need("oxygen")) health.push({ id: "need-oxygen", text: "Backup power or cylinders for powered medical equipment", qty: "confirm with provider", note: "Register with your utility and local health service as a priority customer." });
  sections.push({ id: "health", title: "Health and hygiene", items: health });

  const power: Item[] = [
    { id: "power-torch", text: "Torches or head lamps, with spare batteries", qty: `${Math.min(total, 4)}` },
    { id: "power-bank", text: "Fully charged power bank for phones", qty: "1 or more", note: "A solar charger helps in a long outage." },
    { id: "power-radio", text: "Battery or wind-up radio", qty: "1", note: "Mobile networks often fail first." },
    { id: "power-whistle", text: "Whistle to signal for help", qty: `${Math.min(total, 4)}` },
  ];
  if (has("outage") || has("storm")) {
    power.push({ id: "power-lantern", text: "Lantern, solar or battery powered", qty: "2", note: "Safer than candles." });
  }
  sections.push({ id: "power", title: "Light, power and communication", items: power });

  sections.push({
    id: "docs",
    title: "Documents and money",
    items: [
      { id: "docs-copies", text: "Copies of ID, insurance, property and medical papers", qty: "in a waterproof bag", note: "Keep photos on your phone and in cloud storage too." },
      { id: "docs-cash", text: "Cash in small notes", qty: "enough for a few days", note: "Cards and cash machines fail without power." },
      { id: "docs-contacts", text: "Printed list of key phone numbers", qty: "1 per adult" },
      { id: "docs-photo", text: "Recent photo of each family member and pet", note: "Helps if you are separated." },
    ],
  });

  const shelter: Item[] = [
    { id: "shelter-clothes", text: "Change of clothes, sturdy shoes and a rain layer", qty: `${total} sets` },
    { id: "shelter-blankets", text: "Blanket or sleeping bag", qty: `${total}` },
    { id: "shelter-tools", text: "Multi-tool, duct tape, rope, work gloves", qty: "1 set" },
    { id: "shelter-bag", text: "Go bag packed and kept near the door", qty: "1 per adult", note: "Grab it if you must leave in minutes." },
  ];
  if (n(h.infants) + n(h.children) > 0) shelter.push({ id: "shelter-kids", text: "Comfort items and activities for children", qty: "a few" });
  sections.push({ id: "shelter", title: "Clothing and shelter", items: shelter });

  if (n(h.pets) > 0) {
    sections.push({
      id: "pets",
      title: "Pets",
      items: [
        { id: "pets-food", text: "Pet food and water", qty: `${days + 2} days for ${n(h.pets)} pet${n(h.pets) > 1 ? "s" : ""}` },
        { id: "pets-carrier", text: "Carrier or lead, collar with ID", qty: `${n(h.pets)}` },
        { id: "pets-vet", text: "Vaccination records and any medication", qty: "copy in your documents bag" },
        { id: "pets-place", text: "Know where pets are welcome if you evacuate", note: "Many shelters do not accept animals. Ask now, not during the emergency." },
      ],
    });
  }

  const specific: Item[] = [];
  if (has("flood")) {
    specific.push(
      { id: "flood-high", text: "Identify the nearest high ground and two ways to reach it" },
      { id: "flood-bag", text: "Waterproof bags for documents, phones and medicines", qty: "3" },
      { id: "flood-valuables", text: "Plan to move valuables and electrics above likely water level" },
      { id: "flood-power", text: "Know how to switch off electricity and gas at the mains", note: "Never walk or drive through floodwater." },
    );
  }
  if (has("earthquake")) {
    specific.push(
      { id: "quake-secure", text: "Fix tall furniture, water heaters and heavy items to walls" },
      { id: "quake-shoes", text: "Keep sturdy shoes and a torch under or beside each bed", qty: `${total}` },
      { id: "quake-drill", text: "Practise “drop, cover and hold on” with everyone at home" },
      { id: "quake-gas", text: "Learn how to turn off gas, and where it is", note: "Only if you smell gas or hear a leak." },
    );
  }
  if (has("storm")) {
    specific.push(
      { id: "storm-room", text: "Choose the safest room, with no windows if possible" },
      { id: "storm-secure", text: "Secure or bring in loose outdoor items, shutters or board-up materials" },
      { id: "storm-fuel", text: "Keep the vehicle fuel tank at least half full" },
      { id: "storm-route", text: "Know the official evacuation zone and route for your area" },
    );
  }
  if (has("wildfire")) {
    specific.push(
      { id: "fire-clear", text: "Clear dry leaves and brush from around the home and gutters" },
      { id: "fire-masks", text: "Smoke-rated masks (N95 or FFP2)", qty: `${total * 2}` },
      { id: "fire-early", text: "Agree a trigger for leaving early, before you are told to", note: "Smoke and traffic make late exits dangerous." },
      { id: "fire-windows", text: "Know how to close up the house to keep smoke out" },
    );
  }
  if (has("heat")) {
    specific.push(
      { id: "heat-cool", text: "Identify the coolest room and a nearby cooling centre or shaded public place" },
      { id: "heat-salts", text: "Oral rehydration salts and light, loose clothing", qty: `${total}` },
      { id: "heat-check", text: "Arrange to check on older neighbours and relatives daily" },
      { id: "heat-never", text: "Never leave children or pets in a parked vehicle", note: "A closed car becomes dangerous within minutes." },
    );
  }
  if (has("outage")) {
    specific.push(
      { id: "outage-food", text: "Plan which food to eat first, and keep fridge and freezer doors shut" },
      { id: "outage-charge", text: "Charge phones, power banks and lights as soon as a storm or cut is forecast" },
      { id: "outage-gen", text: "If using a generator, run it outdoors only, far from windows", note: "Carbon monoxide kills." },
    );
  }
  if (specific.length) sections.push({ id: "hazard", title: "For the hazards you chose", items: specific });

  return sections;
}

export interface PlanField {
  id: string;
  label: string;
  hint: string;
}

export const PLAN_FIELDS: PlanField[] = [
  { id: "meet-near", label: "Meeting place near home", hint: "Somewhere safe if you cannot stay in the house, such as a neighbour’s gate or a corner shop." },
  { id: "meet-far", label: "Meeting place outside the neighbourhood", hint: "For when you cannot go home. A relative’s home, a school or a place of worship." },
  { id: "out-contact", label: "Out-of-area contact", hint: "Someone far away everyone calls or messages to say they are safe." },
  { id: "route", label: "Evacuation routes", hint: "Two ways out of your area, and where the roads usually flood or block." },
  { id: "shelter", label: "Nearest official shelter", hint: "Ask your local authority. Note the address and whether pets are allowed." },
  { id: "school", label: "School, work and childcare", hint: "How each will contact you, and who is allowed to collect the children." },
  { id: "alerts", label: "Where you get official alerts", hint: "Local radio station, SMS service, civil protection app or social media account." },
  { id: "special", label: "Who needs extra help", hint: "Anyone who is older, disabled, ill or alone, and who will help them." },
];
