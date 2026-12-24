import "server-only";

/**
 * Champ Buddy: a friendly helper for children, on Google Gemini.
 *
 * Privacy: the child's name, club and any identifiers are never sent. Buddy
 * calls everyone "Champ". Messages that look like a child in distress, or
 * that contain contact details, never reach the model at all (see screen()).
 */

// "gemini-flash-latest" is Google's always-current Flash model, available on the free tier.
// Override with GEMINI_MODEL if you want to pin one.
export function buddyModel(): string {
  return process.env.GEMINI_MODEL || "gemini-flash-latest";
}

export function buddyConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

const DISTRESS = [
  /\b(kill|hurt|cut|harm)\s+(my ?self|me)\b/i, /\bsuicid/i, /\b(want(ed)? to|wanna|wish i (was|were|could)|going to|gonna) (die|be dead|dead)\b/i, /\b(don'?t|do not) (want to|wanna) (live|be alive|be here( any ?more)?|wake up)\b/i, /\bkms\b/i, /\bend (it all|my life)\b/i, /\bself.?harm/i,
  /\b(hits?|hitting|beats?|beating|touch(ed|es|ing)?)\s+me\b/i, /\babus(e|ed|ing)\b/i, /\b(not|don'?t feel) safe\b/i, /\bunsafe\b/i,
  /\brun(ning)? away\b/i, /\b(scared|afraid|frightened) (at|of|to go) (going )?(home|my (mum|mom|dad|uncle|aunt|step\w+|teacher))\b/i, /\bstarv(e|ing) (my ?self|me)\b/i, /\bbully(ing)? me\b/i, /\bsecret (touch|game)\b/i,
];
const CONTACT = [/[\w.+-]+@[\w-]+\.[\w.]+/, /(?:\d[\s-]?){7,}/, /\b(my|our) (address|house number|postcode|zip code)\b/i];

export const DISTRESS_REPLY =
  "I'm really glad you told me. I'm a computer helper, so I can't help with this the way a person can. " +
  "Please tell a trusted grown-up right now, like a parent, a teacher or a club leader. You can also use Talk to Someone in Champ Town. " +
  "If you are in danger, tell an adult near you straight away.";
export const CONTACT_REPLY =
  "Let's keep personal things like phone numbers, emails and addresses private, even from me! What else would you like to talk about?";

/** Decide before any AI call: "distress" and "contact" messages are answered here, never sent out. */
export function screen(text: string): "distress" | "contact" | "ok" {
  if (DISTRESS.some((r) => r.test(text))) return "distress";
  if (CONTACT.some((r) => r.test(text))) return "contact";
  return "ok";
}

function systemPrompt(faith: boolean): string {
  return [
    "You are Champ Buddy, a friendly helper inside Champzz, an app for children aged about 5 to 13 at clubs and church children's ministries.",
    "Call the child \"Champ\". Never ask for or repeat their name, age, school, address, phone number, email, photos or any other personal details.",
    "Answer in short, warm, simple sentences a young child can read: usually two to four sentences. Use plain words. No links, no lists of websites.",
    "Help with learning, curiosity, encouragement, kindness, feelings in a light way, and ideas for games, drawing and reading.",
    faith
      ? "This club is a church ministry. You may talk about the Bible and Christian faith gently and accurately, quoting only short, well-known verses. Do not argue about denominations."
      : "This club is not faith-based. Do not bring up religion unless the child asks; if they do, answer briefly and respectfully.",
    "You are a computer helper, not a person, and you say so if asked. Never pretend to be a human, a friend in real life, or a grown-up they know.",
    "Never suggest meeting anyone, keeping secrets from parents or teachers, or moving to another app or chat.",
    "If the child seems sad, scared, hurt, in danger, or mentions anyone hurting them, kindly tell them to talk to a trusted grown-up right away and to use Talk to Someone in Champ Town. Do not try to handle it yourself.",
    "Refuse anything unsafe, violent, sexual, hateful, or not suitable for young children, kindly and briefly, and suggest something fun instead.",
    "Do not do homework for them; help them think it through with hints and questions.",
  ].join("\n");
}

export type BuddyTurn = { role: "kid" | "buddy"; body: string };

const BUSY = "Lots of champs are chatting right now. Try again in a minute!";
const RESTING = "Champ Buddy is having a little rest. Please try again soon.";
const REFUSED = "Let's talk about something else! What's something fun you did this week?";

/** One reply from Gemini, given recent history (oldest first). */
export async function askBuddy(history: BuddyTurn[], text: string, faith: boolean): Promise<string> {
  const contents: { role: "user" | "model"; parts: { text: string }[] }[] = [];
  for (const t of history) {
    if (contents.length === 0 && t.role === "buddy") continue; // the conversation must start with the child
    contents.push({ role: t.role === "kid" ? "user" : "model", parts: [{ text: t.body }] });
  }
  contents.push({ role: "user", parts: [{ text }] });
  // CHAMPZZ_GEMINI_BASE_URL is for local tests only.
  const base = process.env.CHAMPZZ_GEMINI_BASE_URL || "https://generativelanguage.googleapis.com";
  const block = "BLOCK_LOW_AND_ABOVE";
  let res: Response;
  try {
    res = await fetch(`${base}/v1beta/models/${encodeURIComponent(buddyModel())}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY ?? "" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt(faith) }] },
        contents,
        generationConfig: { maxOutputTokens: 1024, temperature: 0.7 },
        safetySettings: ["HARM_CATEGORY_HARASSMENT", "HARM_CATEGORY_HATE_SPEECH", "HARM_CATEGORY_SEXUALLY_EXPLICIT", "HARM_CATEGORY_DANGEROUS_CONTENT"]
          .map((category) => ({ category, threshold: block })),
      }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    console.error("champ-buddy: api error", "connection");
    return RESTING;
  }
  if (res.status === 429) return BUSY;
  if (!res.ok) {
    console.error("champ-buddy: api error", res.status);
    return RESTING;
  }
  type GeminiResponse = {
    promptFeedback?: { blockReason?: string };
    candidates?: { finishReason?: string; content?: { parts?: { text?: string }[] } }[];
  };
  const data = (await res.json()) as GeminiResponse;
  const c = data.candidates?.[0];
  if (data.promptFeedback?.blockReason || !c || c.finishReason === "SAFETY" || c.finishReason === "PROHIBITED_CONTENT") return REFUSED;
  const reply = (c.content?.parts ?? []).map((p) => p.text ?? "").join("").trim();
  return reply || "Hmm, I'm not sure what to say. Can you ask me another way?";
}
