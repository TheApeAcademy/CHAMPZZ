import { fresh, localDay, type TownSave } from "../../src/features/kids/town3d/save";

/** The town of a kid who has already met everyone, so a test can skip the welcome. */
export const settledTown = (): TownSave => ({
  ...fresh(), coins: 50, intro: 5, have: { beanred: 1 }, hearts: { bisi: 1 },
  pup: { name: "Biscuit", fed: "", washed: "", tricks: {} },
  day: { date: localDay(), jobs: [{ id: "letters", n: 0, at: "new" }], pay: {} },
});
