export interface LearnArticle {
  id: string;
  kicker: string;
  title: string;
  dek: string;
  readMinutes: number;
  cover: { src: string; alt: string };
  paragraphs: string[];
}

export const learnArticles: readonly LearnArticle[] = [
  {
    id: "seed-leaked",
    kicker: "The problem",
    title: "Your seed leaked. Your funds didn't.",
    dek: "Why a leaked seed usually means instant loss, and how a vault changes that.",
    readMinutes: 1,
    cover: { src: "/learn/seed-leaked.jpg", alt: "Engraving of a vault door wrapped in chains, with a key lying on the floor" },
    paragraphs: [
      "A seed phrase is the whole wallet. Whoever holds it can sign anything, and the network cannot tell them apart from you.",
      "Seeds leak in ordinary ways: a phishing page, malware on a laptop, a fake support agent asking you to verify your wallet. Once that happens, an attacker can empty the wallet in a single transaction, usually before anyone notices.",
      "Latch puts the assets you deposit behind rules enforced by the program on-chain. A signature from the owner key is no longer enough to move everything. Withdrawals have to fit the vault's limits, wait their turn, or get a second approval.",
      "Tokens left in the plain wallet are still exposed. Only what you deposit into the vault moves under its rules.",
    ],
  },
  {
    id: "timelock",
    kicker: "Timelock",
    title: "Thieves move in seconds. Your vault makes them wait.",
    dek: "Everyday transfers stay instant. Everything else waits long enough to react.",
    readMinutes: 1,
    cover: { src: "/learn/timelock.jpg", alt: "Engraving of an hourglass filled with coins" },
    paragraphs: [
      "Most theft depends on speed. If funds can move the moment a key is used, there is no window to notice and step in.",
      "A Latch vault keeps the everyday path fast. Transfers to destinations you have marked as trusted, and anything within your daily limit, go through right away.",
      "Every other withdrawal becomes a request that waits through a timelock you choose, from one hour to thirty days. Until the timer ends, the funds stay in the vault.",
      "That wait is the point. It gives you, your guardian and the watchtower time to see the request and cancel it if it isn't yours.",
    ],
  },
  {
    id: "guardian",
    kicker: "Guardian",
    title: "A second key that can't steal.",
    dek: "A key on another device that can stop a withdrawal but never redirect it.",
    readMinutes: 1,
    cover: { src: "/learn/two-keys.jpg", alt: "Engraving of two crossed keys over a strongbox" },
    paragraphs: [
      "Every vault has a guardian: a separate key, ideally on a different device from the one that holds your wallet.",
      "The guardian can approve a pending withdrawal early, cancel one, freeze the vault, or rescue its funds.",
      "Rescue only ever sends funds to the safe address you chose when the vault was created. The guardian cannot pick a new destination, so a compromised guardian key cannot steal either.",
      "That is the design: no single key, owner or guardian, can take funds out of the vault on its own terms.",
    ],
  },
  {
    id: "watchtower",
    kicker: "Watchtower",
    title: "Someone keeps watch while you sleep.",
    dek: "An automated watcher that can freeze a vault in seconds but never move funds.",
    readMinutes: 1,
    cover: { src: "/learn/watchtower.jpg", alt: "Engraving of a lighthouse casting a beam across the water" },
    paragraphs: [
      "A timelock only helps if someone notices the request in time. You can't watch the chain around the clock.",
      "The watchtower is a service that follows your vault's requests. When one looks suspicious, it flags it and can freeze the vault within seconds.",
      "Its powers are deliberately small. It can freeze the vault or cancel a request, and nothing else. It can never move funds.",
      "Once the vault is frozen, the guardian decides what happens next: unfreeze if it was a false alarm, or rescue the funds to the safe address.",
    ],
  },
];
