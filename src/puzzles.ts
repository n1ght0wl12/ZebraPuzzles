import { countSolutions } from './logic';
import type { AtomicClue, Category, Difficulty, Entity, PuzzleDefinition, PuzzleRepository } from './types';

const COLORS = ['Coral', 'Teal', 'Sunshine', 'Indigo', 'Mint', 'Rose'];
const BADGES = ['star', 'moon', 'sun', 'cloud', 'leaf', 'wave'];
const DRINKS = ['coffee', 'tea', 'lemonade', 'hot cocoa', 'sparkling water', 'cider'];

interface CategoryTemplate extends Category {
  describe: (value: string) => string;
  action: (value: string) => string;
}

interface Theme {
  title: string;
  subtitle: string;
  categories: CategoryTemplate[];
}

const people = (label: string, values: readonly string[]): CategoryTemplate => ({ id: 'name', label, values: [...values], describe: (value) => value, action: (value) => `is ${value}` });
const wears = (label: string, values: readonly string[]): CategoryTemplate => ({ id: 'style', label, values: [...values], describe: (value) => `wearing ${value}`, action: (value) => `is wearing ${value}` });
const chooses = (label: string, values: readonly string[]): CategoryTemplate => ({ id: 'choice', label, values: [...values], describe: (value) => `who chose ${value}`, action: (value) => `chose ${value}` });
const brings = (label: string, values: readonly string[]): CategoryTemplate => ({ id: 'item', label, values: [...values], describe: (value) => `with ${value}`, action: (value) => `brought ${value}` });
const has = (label: string, values: readonly string[]): CategoryTemplate => ({ id: 'extra', label, values: [...values], describe: (value) => `with ${value}`, action: (value) => `has ${value}` });
const visits = (label: string, values: readonly string[]): CategoryTemplate => ({ id: 'extra', label, values: [...values], describe: (value) => `at ${value}`, action: (value) => `is at ${value}` });
const drinks = (label: string, values: readonly string[]): CategoryTemplate => ({ id: 'refreshment', label, values: [...values], describe: (value) => `drinking ${value}`, action: (value) => `is drinking ${value}` });

const THEMES: Theme[] = [
  { title: 'Farmers Market Finds', subtitle: 'Shoppers compare their fresh market picks.', categories: [
    people('Shopper', ['Avery', 'Blair', 'Casey', 'Devon', 'Emery', 'Frankie']), wears('Apron', COLORS), chooses('Market Pick', ['apples', 'bread', 'flowers', 'honey', 'jam', 'tea']), brings('Carrier', ['a tote bag', 'a basket', 'a bicycle', 'a scarf', 'a notebook', 'a sunhat']), visits('Market Stall', ['the flower stand', 'the bakery', 'the produce stand', 'the honey stall', 'the jam stand', 'the tea stall']), drinks('Free Sample', ['cider', 'lemonade', 'tea', 'coffee', 'sparkling water', 'hot cocoa']),
  ] },
  { title: 'Weekend Campers', subtitle: 'Campers line up before a bright weekend hike.', categories: [
    people('Camper', ['Harper', 'Jordan', 'Kai', 'Logan', 'Morgan', 'Nico']), wears('Jacket', COLORS), chooses('Trail Activity', ['kayaking', 'stargazing', 'trail walking', 'birdwatching', 'cooking', 'sketching']), brings('Camp Gear', ['a compass', 'a lantern', 'a map', 'a mug', 'a camera', 'a blanket']), has('Trail Snack', ['granola', 'trail mix', 'an apple', 'a biscuit', 'pretzels', 'dried fruit']), drinks('Campfire Drink', DRINKS),
  ] },
  { title: 'Bookshop Browsers', subtitle: 'Readers settle in with their next cozy read.', categories: [
    people('Reader', ['Parker', 'Quinn', 'Riley', 'Sasha', 'Taylor', 'Val']), wears('Cardigan', COLORS), chooses('Book Genre', ['mystery', 'fantasy', 'history', 'poetry', 'science', 'comics']), brings('Reading Accessory', ['a bookmark', 'a receipt', 'a library card', 'a pencil', 'a tea cup', 'a canvas bag']), visits('Reading Nook', ['the window seat', 'the armchair', 'the café table', 'the alcove', 'the sofa', 'the patio']), drinks('Café Drink', DRINKS),
  ] },
  { title: 'Garden Club', subtitle: 'Gardeners trade plants after their monthly meeting.', categories: [
    people('Gardener', ['Wren', 'Yara', 'Zion', 'Arden', 'Bailey', 'Cleo']), wears('Garden Gloves', COLORS), chooses('Plant', ['roses', 'herbs', 'tomatoes', 'succulents', 'dahlias', 'ferns']), brings('Garden Tool', ['a trowel', 'a watering can', 'seed packets', 'gloves', 'a pot', 'a plant tag']), has('Pot Style', ['a terracotta pot', 'a striped pot', 'a blue pot', 'a hanging pot', 'a clay pot', 'a white pot']), drinks('Garden Drink', DRINKS),
  ] },
  { title: 'City Bike Tour', subtitle: 'Cyclists gather at the start of a city ride.', categories: [
    people('Cyclist', ['Drew', 'Ellis', 'Finley', 'Gray', 'Hollis', 'Indie']), wears('Jersey', COLORS), chooses('Route', ['the river route', 'museum loop', 'park trail', 'harbor path', 'old town', 'hill climb']), brings('Ride Gear', ['a bell', 'a helmet', 'a water bottle', 'a repair kit', 'sunglasses', 'a map']), has('Bike Bell', ['a brass bell', 'a silver bell', 'a striped bell', 'a flower bell', 'a black bell', 'a blue bell']), drinks('Ride Refresher', DRINKS),
  ] },
  { title: 'Baking Class', subtitle: 'Bakers reveal their colorful class projects.', categories: [
    people('Baker', ['Jules', 'Kendall', 'Lane', 'Micah', 'Noel', 'Oakley']), wears('Apron', COLORS), chooses('Bake', ['cupcakes', 'cookies', 'sourdough', 'tarts', 'brownies', 'macarons']), brings('Baking Tool', ['a whisk', 'a rolling pin', 'an apron', 'a recipe card', 'a timer', 'a cake stand']), has('Icing Color', COLORS), drinks('Class Drink', DRINKS),
  ] },
  { title: 'Museum Makers', subtitle: 'Artists prepare a small gallery exhibit.', categories: [
    people('Artist', ['Peyton', 'Reese', 'Skyler', 'Tatum', 'Uma', 'Violet']), wears('Smock', COLORS), chooses('Artwork', ['a mural', 'a sculpture', 'a collage', 'a print', 'a mobile', 'a painting']), brings('Art Material', ['charcoal', 'clay', 'ink', 'paper', 'wire', 'pastels']), visits('Display Spot', ['the center wall', 'the east alcove', 'the window ledge', 'the entry wall', 'the plinth', 'the back gallery']), drinks('Studio Drink', DRINKS),
  ] },
  { title: 'Beach Day', subtitle: 'Friends settle in for a sunny afternoon.', categories: [
    people('Beachgoer', ['Willow', 'Xander', 'Yael', 'Zuri', 'Alex', 'Bryn']), wears('Swimsuit', COLORS), chooses('Beach Activity', ['volleyball', 'shell hunting', 'swimming', 'reading', 'sandcastles', 'surfing']), brings('Beach Gear', ['a parasol', 'a cooler', 'a towel', 'a kite', 'a bucket', 'a board']), visits('Sunshade', ['the striped umbrella', 'the blue tent', 'the beach cabana', 'the palm shade', 'the yellow umbrella', 'the lifeguard shade']), drinks('Cooler Drink', DRINKS),
  ] },
  { title: 'Pet Parade', subtitle: 'Pet owners wait for the neighborhood parade.', categories: [
    people('Owner', ['Cameron', 'Dakota', 'Elliot', 'Faye', 'Gale', 'Haven']), wears('T-shirt', COLORS), chooses('Pet', ['a corgi', 'a cat', 'a rabbit', 'a parrot', 'a beagle', 'a turtle']), brings('Pet Accessory', ['a bow tie', 'a bandana', 'a tiny hat', 'a leash', 'a ribbon', 'a blanket']), visits('Parade Spot', ['the grandstand', 'the start line', 'the fountain', 'the bakery corner', 'the judging table', 'the town hall']), drinks('Treat Drink', DRINKS),
  ] },
  { title: 'Coffee Tasting', subtitle: 'Baristas line up with their favorite pours.', categories: [
    people('Barista', ['Ira', 'Juno', 'Kit', 'Lior', 'Maren', 'Nell']), wears('Apron', COLORS), chooses('Coffee Pour', ['espresso', 'cold brew', 'latte', 'mocha', 'pour-over', 'tea']), brings('Cup', ['a ceramic mug', 'a travel cup', 'a saucer', 'a spoon', 'a coaster', 'a thermos']), has('Roast', ['a light roast', 'a medium roast', 'a dark roast', 'a fruity roast', 'a nutty roast', 'a decaf roast']), drinks('Milk Choice', ['oat milk', 'whole milk', 'almond milk', 'soy milk', 'cream', 'no milk']),
  ] },
  { title: 'Science Fair', subtitle: 'Students set up imaginative science displays.', categories: [
    people('Student', ['Orion', 'Priya', 'Remy', 'Sloane', 'Tegan', 'Uri']), wears('Lab Coat', COLORS), chooses('Project', ['a volcano', 'a robot', 'a solar oven', 'a bridge', 'a terrarium', 'a telescope']), brings('Build Material', ['cardboard', 'magnets', 'foil', 'wood', 'moss', 'lenses']), has('Table Number', ['table 1', 'table 2', 'table 3', 'table 4', 'table 5', 'table 6']), drinks('Snack Drink', DRINKS),
  ] },
  { title: 'Music Festival', subtitle: 'Musicians prepare for a neighborhood concert.', categories: [
    people('Musician', ['Vera', 'Wes', 'Xia', 'York', 'Zane', 'Anya']), wears('Stage Outfit', COLORS), chooses('Instrument', ['guitar', 'drums', 'violin', 'keyboard', 'flute', 'bass']), brings('Stage Accessory', ['a pick', 'sticks', 'a case', 'a stand', 'sheet music', 'an amp']), has('Set Time', ['an early set', 'a noon set', 'an afternoon set', 'a sunset set', 'an evening set', 'a closing set']), drinks('Backstage Drink', DRINKS),
  ] },
];

type WithoutId<T> = T extends unknown ? Omit<T, 'id'> : never;
type ClueDraft = WithoutId<AtomicClue>;

interface DifficultyConfig {
  positions: number;
  categoryCount: number;
}

const DIFFICULTY_CONFIG: Record<Difficulty, DifficultyConfig> = {
  'very-easy': { positions: 4, categoryCount: 4 },
  easy: { positions: 4, categoryCount: 4 },
  medium: { positions: 5, categoryCount: 5 },
  hard: { positions: 5, categoryCount: 6 },
  'very-hard': { positions: 5, categoryCount: 6 },
};

const TARGET_CLUE_COUNTS: Record<Difficulty, number> = {
  'very-easy': 14,
  easy: 10,
  medium: 16,
  hard: 19,
  'very-hard': 20,
};

function seeded(seed: number) {
  let value = seed >>> 0;
  return () => ((value = (value * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

function sentence(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function entityAt(category: Category, solution: Record<string, string[]>, position: number): Entity {
  return { categoryId: category.id, value: solution[category.id][position] };
}

export function makePuzzle(difficulty: Difficulty, themeIndex: number, seed: number, generated = false): PuzzleDefinition {
  const theme = THEMES[themeIndex % THEMES.length];
  const { title, subtitle } = theme;
  const config = DIFFICULTY_CONFIG[difficulty];
  const random = seeded(seed);
  const templates = theme.categories.slice(0, config.categoryCount);
  const categories: Category[] = templates.map(({ id, label, values }) => ({ id, label, values: values.slice(0, config.positions) }));
  const templateById = new Map(templates.map((template) => [template.id, template]));
  const templateFor = (entity: Entity) => templateById.get(entity.categoryId)!;
  const person = (entity: Entity) => entity.categoryId === 'name' ? entity.value : `the person ${templateFor(entity).describe(entity.value)}`;
  const action = (entity: Entity) => templateFor(entity).action(entity.value);
  const samePositionText = (left: Entity, right: Entity) => {
    if (left.categoryId === 'name') return `${left.value} ${action(right)}.`;
    if (right.categoryId === 'name') return `${right.value} ${action(left)}.`;
    return sentence(`${person(left)} ${action(right)}.`);
  };
  const solution = Object.fromEntries(categories.map((category) => [category.id, shuffle(category.values, random)]));
  const selected: ClueDraft[] = [];
  const add = (clue: ClueDraft) => selected.push(clue);
  const base = categories[0];
  const baseEntity = (position: number) => entityAt(base, solution, position);
  const immediatelyBefore = (left: Entity, right: Entity): ClueDraft => ({
    type: 'immediately-before', left, right,
    text: sentence(`${person(left)} is immediately before ${person(right)}.`),
  });
  const samePosition = (left: Entity, right: Entity): ClueDraft => ({
    type: 'same-position', left, right, text: samePositionText(left, right),
  });

  // The first category establishes an order. Very Easy exposes it directly;
  // later tiers turn it into a small sequence of deductions instead.
  if (difficulty === 'very-easy') {
    for (let position = 0; position < config.positions - 1; position += 1) {
      const entity = baseEntity(position);
      add({ type: 'at-position', entity, position, text: sentence(`${person(entity)} is in position ${position + 1}.`) });
    }
  } else if (difficulty === 'easy') {
    for (const position of [0, 1]) {
      const entity = baseEntity(position);
      add({ type: 'at-position', entity, position, text: sentence(`${person(entity)} is in position ${position + 1}.`) });
    }
    add(immediatelyBefore(baseEntity(2), baseEntity(3)));
  } else if (difficulty === 'medium') {
    const entity = baseEntity(0);
    add({ type: 'at-position', entity, position: 0, text: sentence(`${person(entity)} is in position 1.`) });
    for (let position = 0; position < config.positions - 1; position += 1) add(immediatelyBefore(baseEntity(position), baseEntity(position + 1)));
  } else {
    const entity = baseEntity(0);
    add({ type: 'at-end', entity, text: sentence(`${person(entity)} is at one of the ends.`) });
    for (let position = 0; position < config.positions - 1; position += 1) add(immediatelyBefore(baseEntity(position), baseEntity(position + 1)));
  }

  // Each category depends on the preceding one. The facts form a logical
  // chain across the board, rather than spelling out rows in grid order.
  for (let categoryIndex = 1; categoryIndex < categories.length; categoryIndex += 1) {
    const parent = categories[categoryIndex - 1];
    const child = categories[categoryIndex];
    const childAt = (position: number) => entityAt(child, solution, position);
    const parentAt = (position: number) => entityAt(parent, solution, position);
    if (difficulty === 'very-hard') {
      add(samePosition(childAt(0), parentAt(0)));
      add(samePosition(childAt(1), parentAt(1)));
      add({
        type: 'between', left: parentAt(1), middle: childAt(2), right: parentAt(3),
        text: sentence(`${person(childAt(2))} is somewhere between ${person(parentAt(1))} and ${person(parentAt(3))}, in that order.`),
      });
      add(immediatelyBefore(childAt(3), parentAt(4)));
    } else {
      for (let position = 0; position < config.positions - 2; position += 1) add(samePosition(childAt(position), parentAt(position)));
      add(immediatelyBefore(childAt(config.positions - 2), parentAt(config.positions - 1)));
    }
  }

  // Very Easy has two friendly confirmations. They are ordinary clues, not
  // combined statements, and make the first tier feel reassuringly guided.
  if (difficulty === 'very-easy') {
    const lastCategory = categories.at(-1)!;
    const middleCategory = categories[1];
    const endEntity = entityAt(lastCategory, solution, config.positions - 1);
    add({ type: 'at-end', entity: endEntity, text: sentence(`${person(endEntity)} is at one of the ends.`) });
    const left = entityAt(middleCategory, solution, 1);
    const right = entityAt(lastCategory, solution, 2);
    add({ type: 'adjacent', left, right, text: sentence(`${person(left)} is next to ${person(right)}.`) });
  }

  const toPuzzle = (drafts: ClueDraft[]): PuzzleDefinition => ({
    version: 3,
    id: `${generated ? 'random' : 'curated'}-${difficulty}-${themeIndex}-${seed}`,
    title,
    subtitle,
    difficulty,
    positions: config.positions,
    categories,
    clues: drafts.map((clue, index) => ({ ...clue, id: `c${index + 1}` } as AtomicClue)),
    solution,
    generated,
  });

  // Remove facts that the rest of the puzzle already proves. This gives each
  // tier its intended density without ever compressing several facts into one
  // long clue. The canonical pass keeps the reduction deterministic; the
  // finished clue order is shuffled below so each puzzle still reads naturally.
  let retained = [...selected];
  while (retained.length > TARGET_CLUE_COUNTS[difficulty]) {
    let removed = false;
    for (let index = 0; index < retained.length; index += 1) {
      const trial = retained.filter((_, candidate) => candidate !== index);
      if (countSolutions(toPuzzle(trial)) === 1) {
        retained = trial;
        removed = true;
        break;
      }
    }
    if (!removed) break;
  }
  const puzzle = toPuzzle(shuffle(retained, random));
  if (countSolutions(puzzle) !== 1) throw new Error('Puzzle generator produced a non-unique puzzle.');
  return puzzle;
}

const difficulties: Difficulty[] = ['very-easy', 'easy', 'medium', 'hard', 'very-hard'];
export const curatedPuzzles = difficulties.flatMap((difficulty, difficultyIndex) =>
  Array.from({ length: 4 }, (_, offset) => makePuzzle(difficulty, difficultyIndex * 4 + offset, 8000 + difficultyIndex * 100 + offset)),
);

export const localPuzzleRepository: PuzzleRepository = {
  list: (difficulty) => curatedPuzzles.filter((puzzle) => !difficulty || puzzle.difficulty === difficulty),
  get: (id) => curatedPuzzles.find((puzzle) => puzzle.id === id),
  random: (difficulty) => makePuzzle(difficulty, Math.floor(Math.random() * THEMES.length), Date.now(), true),
};
