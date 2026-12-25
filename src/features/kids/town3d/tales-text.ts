import type { TaleId } from "./save";

// The words of the Bible stories. Each line has an id so that a recording can
// replace the device's voice (tools/town/voice-script.mjs lists them all).
// The teller's lines keep close to the Bible's own words. Before a child sees
// a change here, somebody trusted on Bible teaching should read it.

export type Speaker = "teller" | "noah" | "nwife" | "daniel" | "darius" | "moses" | "miriam";
export const SPEAKERS: Record<Speaker, { name: string; job: string; how: string }> = {
  teller: { name: "The story", job: "", how: "A warm storyteller at bedtime. Slow, close and calm." },
  noah: { name: "Noah", job: "Ark builder", how: "Old and cheerful, a little out of breath. Certain about God." },
  nwife: { name: "Noah's wife", job: "Looks after everyone", how: "Kind and practical, busy with a hundred animals." },
  daniel: { name: "Daniel", job: "Trusts God", how: "Quiet and steady. Not afraid." },
  darius: { name: "King Darius", job: "King", how: "Worried first, then full of joy. Calling down from above." },
  moses: { name: "Moses", job: "Leads God's people", how: "Strong and gentle, talking over the wind." },
  miriam: { name: "Miriam", job: "Moses' sister", how: "Joyful. Nearly singing." },
};

export const TALE: Record<TaleId, { title: string; about: string; where: string; ref: string; gift: "toyark" | "plushlion" | "songstand"; giftName: string; think: string }> = {
  noah: { title: "Noah and the ark", about: "Finish the boat, lead the animals in and send out the dove.", where: "Genesis 6 to 9", ref: "Genesis 6", gift: "toyark", giftName: "A little ark for your house", think: "God kept his promise to Noah. Who keeps their promises to you?" },
  daniel: { title: "Daniel and the lions", about: "Spend a night in the lions' den, as still as a stone.", where: "Daniel 6", ref: "Daniel 6", gift: "plushlion", giftName: "A cuddly lion for your house", think: "Daniel talked to God even when it was hard. What would you like to tell God today?" },
  moses: { title: "Moses and the sea", about: "Stand with Moses and walk through the middle of the sea.", where: "Exodus 14 and 15", ref: "Exodus 14", gift: "songstand", giftName: "Miriam's tambourine for your house", think: "The people sang because God had saved them. What could you say thank you for?" },
};

type L = readonly [who: Speaker, text: string];
export const LINES = {
  // ------------------------------------------------ Noah, Genesis 6 to 9
  noah_1: ["teller", "Long, long ago, people had forgotten God. They hurt each other every day, and it made God very sad."],
  noah_2: ["teller", "But Noah was different. Noah loved God and walked with him."],
  noah_3: ["noah", "There you are! God told me to build an ark. It is a boat, and it is bigger than anything you have ever seen."],
  noah_4: ["noah", "A great flood is coming, and God will keep us safe inside. Three pegs to go. Will you help me?"],
  noah_5: ["noah", "Strong work! Not one drop will get through that. Now turn around. Look who is coming!"],
  noah_6: ["teller", "Two by two they came to Noah, just as God had said."],
  noah_7: ["noah", "Walk up to them and they will follow you. Then lead them up the ramp."],
  noah_8: ["noah", "Is that everyone? Wait. Who is that, right at the back?"],
  noah_9: ["noah", "The tortoises! They set off before all the others. Will you carry them?"],
  noah_10: ["noah", "Did you feel that? A raindrop. Inside, everyone!"],
  noah_11: ["teller", "When the last one was inside, God himself shut the door."],
  noah_12: ["teller", "It rained for forty days and forty nights. The water covered everything, and the ark floated on the top."],
  noah_13: ["nwife", "Hush now, the storm cannot get in. But listen to those tummies! Can you help me feed them?"],
  noah_14: ["nwife", "Apples for the elephants, corn for the sheep, and hay for the giraffes and the zebras."],
  noah_15: ["nwife", "And the lions do not like the thunder. Would you stroke one until he sleeps?"],
  noah_16: ["teller", "God remembered Noah, and every animal with him. He sent a wind, and at last the rain stopped."],
  noah_17: ["noah", "Listen. No rain! Let us ask the dove if there is any dry land. Hold her gently, then let her fly."],
  noah_18: ["teller", "She flew and flew, but there was nowhere to land. So she came back to Noah."],
  noah_19: ["teller", "Noah waited seven more days. Then he sent her out again."],
  noah_20: ["noah", "Look in her beak! An olive leaf. Somewhere out there, the trees are growing again."],
  noah_21: ["teller", "The ground was dry. Out they came, every one of them, and Noah thanked God."],
  noah_22: ["teller", "Then God put a rainbow in the clouds, and he made a promise. Never again would a flood cover the whole earth."],
  noah_23: ["noah", "When you see a rainbow, remember this day. God keeps his promises."],
  // ------------------------------------------------ Daniel, Daniel 6
  daniel_1: ["teller", "Daniel lived far from home and worked for King Darius. Three times every day, he knelt down and prayed to God."],
  daniel_2: ["teller", "Some jealous men tricked the king into a new law. For thirty days, people could only pray to the king."],
  daniel_3: ["teller", "Daniel kept on praying to God. So they put him in the lions' den and shut it with a stone."],
  daniel_4: ["daniel", "Hello, friend. You can stay close to me. God is here, even down in the dark."],
  daniel_5: ["daniel", "It is going to be a long night. Could you find some straw for us to sit on?"],
  daniel_6: ["daniel", "That is much better. Oh. The lions have noticed us. Stay very, very still."],
  daniel_7: ["teller", "God sent his angel, and the angel shut the lions' mouths."],
  daniel_8: ["daniel", "See? They are as gentle as lambs. This one wants you to stroke him."],
  daniel_9: ["daniel", "I am going to thank God now. You can too. Use your own words, or just be quiet with me."],
  daniel_10: ["teller", "Up in the palace the king could not eat and could not sleep. But down in the den, Daniel was safe all night."],
  daniel_11: ["darius", "Daniel! Has your God been able to save you from the lions?"],
  daniel_12: ["daniel", "Good morning, my king! God sent his angel to shut the lions' mouths. They have not hurt me at all."],
  daniel_13: ["darius", "Lift him out! Everyone should know about Daniel's God. He is the living God. He rescues, and he saves."],
  // ------------------------------------------------ Moses, Exodus 14 and 15
  moses_1: ["teller", "God's people had been slaves in Egypt for hundreds of years. Now God had set them free, and Moses was leading them out."],
  moses_2: ["teller", "But the king of Egypt changed his mind. His army was coming behind them, and the deep sea was in front."],
  moses_3: ["miriam", "Moses, where can we go? There is water as far as I can see."],
  moses_4: ["moses", "Do not be afraid. Stand still, and see how God will save us today."],
  moses_5: ["moses", "God told me to stretch out my hand over the sea. Come and stand by me. Do it with me!"],
  moses_6: ["teller", "All night long, God pushed the sea back with a strong wind. The water stood up like a wall on both sides."],
  moses_7: ["moses", "Dry ground! Off we go. A little lamb and a basket got left behind in there. Can you find them?"],
  moses_8: ["miriam", "You found them! Come up onto the sand, quickly."],
  moses_9: ["teller", "When the very last person was across, Moses stretched out his hand again, and the sea came back."],
  moses_10: ["teller", "They were safe. The army could never hurt them again, and the people trusted God."],
  moses_11: ["miriam", "I have to sing! Take my other tambourine and shake it with me."],
  moses_12: ["miriam", "Sing to the Lord, because he has won!"],
  moses_13: ["moses", "Remember today. When there was no way through, God made one."],
} as const satisfies Record<string, L>;
export type LineId = keyof typeof LINES;
