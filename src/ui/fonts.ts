const FACES = ['500 20px "Chakra Petch"', '700 20px "Chakra Petch"', '400 16px Inter', '600 16px Inter'];
const LONGEST_WAIT = 2500; // after this the game starts with the system's own fonts

/** Resolves when the web fonts are ready, or when they take too long. */
export async function loadFonts(link: HTMLLinkElement | null): Promise<void> {
  const ready = (async () => {
    if (link && !link.sheet) {
      await new Promise((done) => {
        link.addEventListener('load', done, { once: true });
        link.addEventListener('error', done, { once: true });
      });
    }
    await Promise.all(FACES.map((face) => document.fonts.load(face)));
  })().catch(() => {});
  await Promise.race([ready, new Promise((done) => setTimeout(done, LONGEST_WAIT))]);
}
