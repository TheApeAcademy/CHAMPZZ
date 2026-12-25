import type { Who } from "./save";

// The weekly Champzz class, for children who have no church or club. One lesson
// a week, then round again. `checked` turns true only after somebody trusted on
// Bible teaching has read that lesson. The owner chose to show them all on the live
// site before that (December 2026); set SHOW_UNCHECKED to false to hide unread ones.
// tools/town/check-lessons.mjs makes sure every verse matches the Bible we ship.

export type Lesson = { id: string; title: string; ref: string; who: Who; story: string[]; verse: string; verseRef: string; ask: { q: string; a: [string, string, string]; right: 0 | 1 | 2; why: string }[]; go: string; checked: boolean };

export const SHOW_UNCHECKED = true;
export const LESSONS: Lesson[] = [
  { id: "made", title: "God made it all", ref: "Genesis 1", who: "okoro", checked: false,
    story: ["Before there was a town, or a tree, or a fish, there was God.", "God said, \"Let there be light,\" and there was light. Just like that!", "He made the sky, the sea and the land. He made plants, stars, fish, birds and animals.", "Then God made people, and he made them to be like him.", "He looked at everything he had made. It was very good. And that means you, too."],
    verse: "God saw everything that he had made, and, behold, it was very good.", verseRef: "Genesis 1:31",
    ask: [{ q: "What did God make with his words first?", a: ["Light", "A boat", "A dog"], right: 0, why: "God said, \"Let there be light.\"" }, { q: "What did God think of everything he made?", a: ["It needed more work", "It was very good", "It was too small"], right: 1, why: "God saw that it was very good." }],
    go: "Go outside and find three things God made. Say thank you for each one." },
  { id: "shepherd", title: "The sheep that got lost", ref: "Luke 15:1 to 7", who: "okoro", checked: false,
    story: ["Jesus told a story about a man who had one hundred sheep.", "One day he counted them. Ninety-eight, ninety-nine. One was missing!", "So he left the ninety-nine and went to look for the lost one, until he found it.", "He put it on his shoulders and carried it home. He called his friends and said, \"Be happy with me!\"", "Jesus said God is like that. You matter to him, and he comes looking for you."],
    verse: "Rejoice with me, for I have found my sheep which was lost!", verseRef: "Luke 15:6",
    ask: [{ q: "How many sheep were lost?", a: ["One", "Ten", "Ninety-nine"], right: 0, why: "Only one was lost, and it still mattered." }, { q: "What did the man do when he found it?", a: ["He was cross with it", "He sold it", "He carried it home and was glad"], right: 2, why: "He carried it home on his shoulders, full of joy." }],
    go: "Is somebody on their own today? Go and say hello to them." },
  { id: "samaritan", title: "A good neighbour", ref: "Luke 10:25 to 37", who: "bisi", checked: false,
    story: ["Someone asked Jesus, \"Who is my neighbour?\" So Jesus told a story.", "A man was walking on a lonely road. Robbers hurt him and left him there.", "Two people saw him, and both of them walked past on the other side.", "Then a man from Samaria came. His people and the hurt man's people were not friends. But he stopped.", "He looked after his cuts, put him on his own animal and paid for him to stay somewhere safe. Jesus said, \"Go and do likewise.\""],
    verse: "You shall love your neighbour as yourself.", verseRef: "Matthew 22:39",
    ask: [{ q: "Who stopped to help the hurt man?", a: ["The first person", "The man from Samaria", "Nobody"], right: 1, why: "The Samaritan stopped, even though their people were not friends." }, { q: "Who does Jesus want us to be kind to?", a: ["Only our friends", "Only people like us", "Anyone who needs help"], right: 2, why: "A neighbour can be anybody." }],
    go: "Do one kind thing today for somebody you do not usually help." },
  { id: "david", title: "David and the giant", ref: "1 Samuel 17", who: "ada", checked: false,
    story: ["Goliath was a huge soldier. Every day he shouted at God's people, and everyone was afraid.", "David was young. He looked after his father's sheep.", "David said, \"God kept me safe from a lion and a bear. He will keep me safe now.\"", "The king gave him armour, but it was too heavy. So David took his sling and five smooth stones.", "David was not the strongest. He trusted God, and God gave him the win that day."],
    verse: "The battle is Yahweh’s", verseRef: "1 Samuel 17:47",
    ask: [{ q: "What was David's job?", a: ["A soldier", "Looking after sheep", "A king"], right: 1, why: "David was a shepherd." }, { q: "Why was David brave?", a: ["He trusted God", "He was the biggest", "He had the best armour"], right: 0, why: "David knew God was with him." }],
    go: "What feels like a giant to you? Tell God about it, and tell a grown-up you trust." },
  { id: "storm", title: "Jesus and the storm", ref: "Mark 4:35 to 41", who: "musa", checked: false,
    story: ["One evening Jesus and his friends got into a boat to cross the lake.", "A big storm came. The waves splashed over the side, and the boat began to fill up.", "Jesus was asleep on a cushion! His friends woke him. \"Teacher, don't you care?\"", "Jesus stood up and said to the sea, \"Peace! Be still!\" The wind stopped, and it was calm.", "His friends said, \"Who is this? Even the wind and the sea obey him!\""],
    verse: "Peace! Be still!", verseRef: "Mark 4:39",
    ask: [{ q: "What was Jesus doing in the storm?", a: ["Fishing", "Swimming", "Sleeping"], right: 2, why: "He was asleep at the back of the boat." }, { q: "What happened when Jesus spoke?", a: ["The sea was calm", "It rained more", "The boat went faster"], right: 0, why: "Even the wind and the sea listen to Jesus." }],
    go: "When you feel worried, breathe in slowly and remember: Jesus is with me." },
  { id: "bread", title: "Five loaves and two fish", ref: "John 6:1 to 13", who: "bisi", checked: false,
    story: ["Thousands of people had followed Jesus up a hill, and it was time to eat.", "There were no shops. But one boy had five small loaves and two fish.", "It was not much. He gave it anyway.", "Jesus said thank you to God, and shared it out. Everyone ate as much as they wanted!", "Afterwards they filled twelve baskets with what was left."],
    verse: "There is a boy here who has five barley loaves and two fish", verseRef: "John 6:9",
    ask: [{ q: "Who shared their food?", a: ["A king", "A boy", "A baker"], right: 1, why: "A boy gave what he had." }, { q: "How many baskets were left over?", a: ["None", "Two", "Twelve"], right: 2, why: "Twelve full baskets!" }],
    go: "Share something today, even if it is only small." },
  { id: "zacchaeus", title: "The man in the tree", ref: "Luke 19:1 to 10", who: "femi", checked: false,
    story: ["Zacchaeus was rich, but he had taken money that was not his. People did not like him.", "Jesus came to town. Zacchaeus was too short to see, so he ran ahead and climbed a tree.", "Jesus stopped under the tree and looked up. \"Zacchaeus, hurry and come down! I must stay at your house today.\"", "People grumbled. But Jesus knew his name and wanted to be his friend.", "Zacchaeus changed. He gave back four times what he took, and gave half of what he had to the poor."],
    verse: "For the Son of Man came to seek and to save that which was lost.", verseRef: "Luke 19:10",
    ask: [{ q: "Why did Zacchaeus climb a tree?", a: ["To pick fruit", "To see Jesus", "To hide"], right: 1, why: "He was short, and there was a big crowd." }, { q: "What did Zacchaeus do afterwards?", a: ["He gave money back", "He ran away", "He stayed the same"], right: 0, why: "Meeting Jesus changed him." }],
    go: "Is there something you need to put right? Say sorry to that person today." },
  { id: "pray", title: "Talking to God", ref: "Matthew 6:5 to 13", who: "teju", checked: false,
    story: ["Jesus' friends saw that he often went somewhere quiet to pray.", "Praying means talking to God. You do not need big words, and you do not need to show off.", "Jesus said God knows what you need before you ask him.", "Then he taught them a prayer that starts, \"Our Father in heaven.\"", "You can talk to God anywhere. In bed, on the bus, or at the top of a slide."],
    verse: "your Father knows what things you need, before you ask him.", verseRef: "Matthew 6:8",
    ask: [{ q: "What is praying?", a: ["Talking to God", "Reading fast", "Being loud"], right: 0, why: "Praying is talking with God." }, { q: "Where can you pray?", a: ["Only in a church", "Only at night", "Anywhere"], right: 2, why: "God hears you everywhere." }],
    go: "Tell God one thing you are thankful for, and one thing you need help with." },
  { id: "prodigal", title: "The dad who waited", ref: "Luke 15:11 to 32", who: "musa", checked: false,
    story: ["A son asked his father for his share of the money. Then he went far away and wasted it all.", "He was so hungry that he wanted to eat the pigs' food.", "He thought, \"I will go home and say sorry.\"", "While he was still far off, his father saw him, and ran to him, and hugged him.", "There was a party! Jesus told this story so we know what God's love is like."],
    verse: "But while he was still far off, his father saw him, and was moved with compassion, and ran", verseRef: "Luke 15:20",
    ask: [{ q: "What did the father do when he saw his son?", a: ["He shut the door", "He ran to him", "He hid"], right: 1, why: "He ran to him and hugged him." }, { q: "What does this story show us?", a: ["God loves us and welcomes us back", "Pigs are clever", "Never go on a trip"], right: 0, why: "God is always glad when we come back to him." }],
    go: "Give someone in your family a hug, and tell them you are glad they are yours." },
  { id: "ruth", title: "Ruth stays", ref: "Ruth 1 and 2", who: "ada", checked: false,
    story: ["Naomi was sad. Her husband and her two sons had died, and she was far from home.", "She told Ruth, the wife of one of her sons, \"Go back to your own family.\"", "But Ruth said, \"Where you go, I will go.\" And she stayed with her.", "Ruth worked hard in the fields, picking up grain so they could both eat.", "The farmer, Boaz, saw how kind she was and made sure she was safe. God gave them all a new family."],
    verse: "for where you go, I will go", verseRef: "Ruth 1:16",
    ask: [{ q: "What did Ruth do when Naomi was sad?", a: ["She stayed with her", "She went home", "She laughed"], right: 0, why: "Ruth was a loyal friend." }, { q: "How did Ruth help?", a: ["She built a house", "She picked up grain for food", "She sang songs"], right: 1, why: "She worked hard in the fields." }],
    go: "Sit with somebody who is sad today. You do not have to fix it. Just stay." },
  { id: "fruit", title: "Good fruit", ref: "Galatians 5:22 and 23", who: "okoro", checked: false,
    story: ["An orange tree does not try hard to make oranges. They grow because the tree is alive.", "Paul wrote that when God's Spirit lives in us, good things grow in us.", "Love, joy, peace, patience, kindness, goodness, faith, gentleness and self-control.", "Fruit does not grow in one day. It takes time, and rain, and sun.", "So do not worry if you are not patient yet. Keep close to God, and keep growing."],
    verse: "But the fruit of the Spirit is love, joy, peace, patience, kindness, goodness, faith, gentleness, and self-control.", verseRef: "Galatians 5:22-23",
    ask: [{ q: "Which of these is a fruit of the Spirit?", a: ["Winning", "Kindness", "Shouting"], right: 1, why: "Kindness is on the list." }, { q: "How does fruit grow?", a: ["Slowly", "In one second", "By magic"], right: 0, why: "Good things take time to grow." }],
    go: "Pick one fruit, like patience, and practise it until bedtime." },
  { id: "alive", title: "Jesus is alive", ref: "Luke 24:1 to 12", who: "femi", checked: false,
    story: ["Jesus died on a cross, and his friends were very sad. They put him in a tomb, with a big stone in front.", "On Sunday, very early, some women went to the tomb. The stone was rolled away!", "Two men in shining clothes said, \"Why are you looking for the living among the dead? He is not here. He is risen!\"", "They ran to tell the others. At first nobody believed them.", "But it was true. Jesus is alive! That is why Christians are so full of hope."],
    verse: "He isn’t here, but is risen.", verseRef: "Luke 24:6",
    ask: [{ q: "What did the women find?", a: ["The stone was rolled away", "A garden party", "A boat"], right: 0, why: "The stone was moved, and Jesus was not there." }, { q: "Why are Christians full of hope?", a: ["They got a present", "It was sunny", "Jesus is alive"], right: 2, why: "He is risen!" }],
    go: "Tell someone at home the best news you heard today." },
];

/** Which week of the year it is where the kid lives, like 2026-W52. */
export function weekOf(d = new Date()): { key: string; n: number } {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y = t.getUTCFullYear(), n = Math.ceil(((t.getTime() - Date.UTC(y, 0, 1)) / 86_400_000 + 1) / 7);
  return { key: `${y}-W${String(n).padStart(2, "0")}`, n };
}
/** This week's lesson. A live site only gets lessons that have been checked. */
export function lessonFor(week: number, all: boolean): Lesson | null { const l = all ? LESSONS : LESSONS.filter((q) => q.checked); return l.length ? l[week % l.length]! : null; }
