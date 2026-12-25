import type { Decor, Food, Seed, TaleId, TownSave, Trick, Who } from "./save";

// The neighbours, the jobs they give, what is in the shop and the recipes.
// Sentences are short so a new reader manages them, and every one can be
// spoken: the first part of each key is the file name of its recording.

export const NEIGHBOURS: Record<Who, { name: string; job: string; first: string; hello: string[]; story: [string, string][]; gift: [Decor, Decor] }> = {
  bisi: { name: "Mama Bisi", job: "Baker", first: "Welcome, welcome! I am Mama Bisi. If you smell bread, follow it. You will find me.", gift: ["cake", "flowers"],
    hello: ["There you are! Come and stand where I can see you.", "I can smell something good. Can you?", "Did you eat today? A Champ needs breakfast."],
    story: [["bisi_s1", "I learned to bake from my grandma. My first cake was as flat as a plate. We ate it anyway!"], ["bisi_s2", "I always bake one extra. You never know who might come by hungry."], ["bisi_s3", "When I moved here I knew nobody. So I took a warm loaf to every door. Now I have a whole town of friends."]] },
  okoro: { name: "Mr Okoro", job: "Gardener", first: "Good day, new neighbour! I am Mr Okoro. I look after everything green around here.", gift: ["sunpot", "monstera"],
    hello: ["Mind the seedlings! They are only babies.", "Shh. If you stand still you can hear things grow.", "Muddy hands are happy hands."],
    story: [["okoro_s1", "A seed looks like nothing at all. Then you wait, and one day it waves at you."], ["okoro_s2", "A storm once flattened my whole garden. I sat down and cried. Then I planted it again."], ["okoro_s3", "I give away half of what I grow. It tastes better when somebody else is eating it too."]] },
  femi: { name: "Femi", job: "Postman", first: "A new address! I love a new address. I am Femi, and I bring the post.", gift: ["postbox", "globe"],
    hello: ["Special delivery! One big hello, for you.", "I walk ten thousand steps a day. My shoes are very tired.", "I know every door in this town."],
    story: [["femi_s1", "I got lost on my first day. I posted a birthday card to a duck."], ["femi_s2", "Some people never get letters. So every week I write one myself and post it to them."], ["femi_s3", "I had a hard time talking when I was small. My words got stuck. A kind teacher waited for me. I never forgot it."]] },
  musa: { name: "Uncle Musa", job: "Fisherman", first: "Ah, a new face. Uncle Musa is my name. Fishing is my game.", gift: ["bigfish", "tank"],
    hello: ["Quiet now. The fish are listening.", "Sit with me. There is no hurry here.", "The pond has been asking about you."],
    story: [["musa_s1", "I caught the golden fish once. It looked so surprised that I let it go."], ["musa_s2", "The secret is waiting. I am very good at waiting."], ["musa_s3", "My brother and I had a big quarrel. One day I took two rods to his house. We did not say much. We just fished. That was our sorry."]] },
  ada: { name: "Coach Ada", job: "Coach", first: "Hey there! I am Coach Ada. Do you like football? Do not worry, I will teach you.", gift: ["goal", "football"],
    hello: ["Ready to move those feet?", "I saw you running. Nice and quick!", "Miss one? Good. Now you know where not to kick."],
    story: [["ada_s1", "I was always picked last at school. So I practised with a rolled up sock."], ["ada_s2", "I lost my very first match by nine goals. I shook every hand and went home to practise."], ["ada_s3", "Winning feels good for a day. Helping a friend up off the grass feels good for much longer."]] },
  teju: { name: "Auntie Teju", job: "Toymaker", first: "Hello, hello! I am Auntie Teju. I make toys, chairs and one or two mistakes.", gift: ["robot", "arcade"],
    hello: ["Careful, the glue is still wet!", "I made something new this morning. I made it twice, because I dropped it.", "Everything in my shop was once just an idea."],
    story: [["teju_s1", "My first robot only walked backwards. I called it a very shy robot."], ["teju_s2", "When something breaks I do not throw it out. I ask it what it wants to be next."], ["teju_s3", "People said girls do not build rockets. I was too busy building one to hear them."]] },
};
/** Hearts needed for each story, and for the two gifts that come with the second and third. */
export const HEARTS = [2, 5, 9] as const;

export type Task =
  | { do: "bake"; food: Food } | { do: "water"; n: number } | { do: "post"; what: "letter" | "parcel"; to: string[] } | { do: "duck" }
  | { do: "fish"; n: number } | { do: "goals"; n: number } | { do: "find"; what: "banana" | "ball" | "berries"; n: number };
export type Job = { id: string; who: Who; title: string; ask: string; todo: string; thanks: string; task: Task; coins: number };
export const JOBS: Job[] = [
  { id: "bake_pancakes", who: "bisi", title: "Pancakes for Mama Bisi", ask: "My oven is having a nap. Could you make me some pancakes in your kitchen?", todo: "Make pancakes at home", thanks: "Oh, these are golden all the way round. You have baker's hands!", task: { do: "bake", food: "pancakes" }, coins: 14 },
  { id: "bake_party", who: "bisi", title: "Party cupcakes", ask: "It is Femi's birthday and I am one cupcake short. Can you bake me some?", todo: "Bake cupcakes at home", thanks: "Look at that icing! Femi is going to do a dance.", task: { do: "bake", food: "cupcakes" }, coins: 14 },
  { id: "bake_puffs", who: "bisi", title: "Puff-puff to share", ask: "Everyone at the square wants puff-puff. Will you help me and make a bowl?", todo: "Make puff-puff at home", thanks: "Round, warm and gone in one minute. Thank you, my Champ.", task: { do: "bake", food: "puffs" }, coins: 14 },
  { id: "fruit", who: "bisi", title: "Runaway bananas", ask: "Oh no! The wind blew my bananas all over town. Can you find four of them?", todo: "Find the bananas", thanks: "All four! Not even one bruise.", task: { do: "find", what: "banana", n: 4 }, coins: 12 },
  { id: "water", who: "okoro", title: "A thirsty garden", ask: "The sun is hot and my knees are old. Will you look after three garden beds?", todo: "Plant or water 3 garden beds", thanks: "Look at those leaves standing up. They are saying thank you.", task: { do: "water", n: 3 }, coins: 12 },
  { id: "berries", who: "okoro", title: "Lost berry bowls", ask: "I put down three bowls of berries and now I cannot find them. Can you?", todo: "Find the berry bowls", thanks: "There they are! Have one. Have two.", task: { do: "find", what: "berries", n: 3 }, coins: 12 },
  { id: "letters", who: "femi", title: "Three letters", ask: "My bag is full and my feet hurt. Will you take three letters for me?", todo: "Deliver the letter", thanks: "All delivered! You are quicker than me, and I have the hat.", task: { do: "post", what: "letter", to: ["who:okoro", "door:class", "who:musa"] }, coins: 14 },
  { id: "letters2", who: "femi", title: "Good news letters", ask: "These letters are full of good news. Can you take them round?", todo: "Deliver the letter", thanks: "Every smile you see today, you helped to make.", task: { do: "post", what: "letter", to: ["who:teju", "door:bible", "who:ada"] }, coins: 14 },
  { id: "parcel", who: "teju", title: "Two parcels", ask: "I made presents for Mama Bisi and Uncle Musa. Will you carry them? Gently!", todo: "Carry the parcel", thanks: "No dents and no rattles. Perfect carrying!", task: { do: "post", what: "parcel", to: ["who:bisi", "who:musa"] }, coins: 14 },
  { id: "balls", who: "teju", title: "Bouncy trouble", ask: "I tested my new bouncy balls. They work too well! Three got away.", todo: "Find the bouncy balls", thanks: "Got them all! I will make the next ones less bouncy. Maybe.", task: { do: "find", what: "ball", n: 3 }, coins: 12 },
  { id: "duck", who: "musa", title: "The lost duckling", ask: "One little duck did not come home. Will you look for it and walk it back to the pond?", todo: "Find the lost duck", thanks: "Safe and splashing. Its mum has not stopped quacking about you.", task: { do: "duck" }, coins: 14 },
  { id: "fish", who: "musa", title: "Fish with me", ask: "I will hum and you will fish. Catch two for me, then let them swim home.", todo: "Catch 2 fish at the pond", thanks: "Two! And you were so patient. That is the hard part.", task: { do: "fish", n: 2 }, coins: 12 },
  { id: "goals", who: "ada", title: "Beat the keeper", ask: "I am in goal today. Think you can put three past me?", todo: "Score 3 goals against Coach Ada", thanks: "Three goals! I did not even let you win. Well played.", task: { do: "goals", n: 3 }, coins: 12 },
];
export const jobOf = (id: string) => JOBS.find((j) => j.id === id);

const mix = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
/** Three jobs a day from three different neighbours. The same day always gives the same three. */
export function jobsFor(date: string, luck = 0): TownSave["day"]["jobs"] {
  const pool = [...JOBS].map((j) => ({ j, k: mix(`${date}:${luck}:${j.id}`) })).sort((a, b) => a.k - b.k), out: Job[] = [];
  for (const { j } of pool) if (out.length < 3 && !out.some((o) => o.who === j.who || o.task.do === j.task.do)) out.push(j);
  return out.map((j) => ({ id: j.id, n: 0, at: "new" }));
}
export const needs = (t: Task) => (t.do === "post" ? t.to.length : "n" in t ? t.n : 1);

export const SHOP: Record<Decor, { name: string; price: number | null; from?: Who | TaleId }> = {
  beanred: { name: "Red beanbag", price: 20 }, beanblue: { name: "Blue beanbag", price: 20 }, fern: { name: "Fern", price: 12 }, lamp: { name: "Tall lamp", price: 24 }, star: { name: "Star light", price: 28 }, rug: { name: "Round rug", price: 18 }, rainbow: { name: "Rainbow rug", price: 30 },
  shelf: { name: "Bookshelf", price: 45 }, chair: { name: "Comfy chair", price: 40 }, bigbear: { name: "Giant bear", price: 60 }, telescope: { name: "Telescope", price: 55 }, tent: { name: "Den tent", price: 65 }, easel: { name: "Painting easel", price: 35 },
  drums: { name: "Drum kit", price: 70 }, guitar: { name: "Guitar", price: 40 }, keyboard: { name: "Keyboard", price: 60 }, castle: { name: "Toy castle", price: 75 }, rocket: { name: "Rocket", price: 80 }, bounce: { name: "Trampoline", price: 90 },
  cake: { name: "Cake stand", price: null, from: "bisi" }, flowers: { name: "Fresh flowers", price: null, from: "bisi" }, sunpot: { name: "Sunflower pot", price: null, from: "okoro" }, monstera: { name: "Big leafy plant", price: null, from: "okoro" }, postbox: { name: "Post box", price: null, from: "femi" }, globe: { name: "World globe", price: null, from: "femi" },
  toyark: { name: "Little ark", price: null, from: "noah" }, plushlion: { name: "Cuddly lion", price: null, from: "daniel" }, songstand: { name: "Miriam's tambourine", price: null, from: "moses" },
  bigfish: { name: "Golden fish", price: null, from: "musa" }, tank: { name: "Fish tank", price: null, from: "musa" }, goal: { name: "Mini goal", price: null, from: "ada" }, football: { name: "Match ball", price: null, from: "ada" }, robot: { name: "Robot friend", price: null, from: "teju" }, arcade: { name: "Arcade machine", price: null, from: "teju" },
};
/** What a piece of furniture lets you do once it stands in your room. */
export const USES: Partial<Record<Decor, { id: string; label: string }>> = {
  beanred: { id: "act:sit", label: "Flop down" }, beanblue: { id: "act:sit", label: "Flop down" }, chair: { id: "act:sit", label: "Sit down" }, drums: { id: "act:drums", label: "Play the drums" }, guitar: { id: "act:guitar", label: "Play the guitar" }, keyboard: { id: "act:piano", label: "Play the keyboard" }, easel: { id: "act:draw", label: "Paint a picture" },
  tank: { id: "act:fish", label: "Feed the fish" }, globe: { id: "act:globe", label: "Spin the globe" }, cake: { id: "act:snack", label: "Have some cake" }, bounce: { id: "decor:bounce", label: "Bounce" }, bigbear: { id: "decor:hug", label: "Hug the bear" }, telescope: { id: "decor:stars", label: "Look at the stars" }, robot: { id: "decor:robot", label: "Say hello to the robot" }, rocket: { id: "decor:rocket", label: "3, 2, 1, go" },
};

export const RECIPES: Record<Food, { name: string; mix: string[]; cook: string; tops: { id: string; label: string; colour: string }[] }> = {
  pancakes: { name: "Pancakes", mix: ["flour", "egg", "milk", "butter"], cook: "Take them off", tops: [{ id: "berries", label: "Berries", colour: "#C94A4A" }, { id: "banana", label: "Banana", colour: "#F4CF45" }, { id: "butter", label: "Butter", colour: "#F6D66B" }] },
  cupcakes: { name: "Cupcakes", mix: ["flour", "sugar", "egg", "butter"], cook: "Take them out", tops: [{ id: "pink", label: "Pink icing", colour: "#F29BB2" }, { id: "blue", label: "Blue icing", colour: "#8CC4EE" }, { id: "gold", label: "Gold icing", colour: "#F6CB55" }] },
  puffs: { name: "Puff-puff", mix: ["flour", "sugar", "milk", "banana"], cook: "Take them out", tops: [{ id: "plain", label: "Plain", colour: "#C98F55" }, { id: "sugar", label: "Sugar", colour: "#FFFFFF" }, { id: "honey", label: "Honey", colour: "#E3A02E" }] },
};
export const ITEM: Record<string, string> = { flour: "Flour", egg: "Egg", milk: "Milk", butter: "Butter", sugar: "Sugar", banana: "Banana", berries: "Berries" };
export const CROPS: Record<Seed, { name: string; days: number; coins: number }> = { carrot: { name: "Carrots", days: 2, coins: 8 }, strawberry: { name: "Strawberries", days: 2, coins: 8 }, tomato: { name: "Tomatoes", days: 3, coins: 12 }, sunflower: { name: "Sunflowers", days: 3, coins: 12 } };
export const CATCH: Record<string, string> = { fish_sun: "sunny fish", fish_blue: "blue river fish", fish_pink: "little pink fish", fish_green: "spotty green fish", fish_gold: "golden fish", boot: "old boot" };
export const TRICK: Record<Trick, string> = { sit: "Sit", spin: "Spin", beg: "Up high", roll: "Roll over", shake: "Shake paws" };
export const LEARNT = 3;
export const INTRO: [string, string][] = [["intro_1", "Welcome to Champ Town! I am Mama Bisi. We have been waiting for you."], ["intro_2", "You see the house with the red roof? That one is yours."], ["intro_3", "Here are your keys. Off you go. There is a surprise inside!"]];
