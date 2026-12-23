// Talks to the page's own Web Worker, so the tests measure exactly what visitors get.

/** Remembers the page's worker. Call it before the page opens. */
export const listen = (page) =>
  page.addInitScript(() => {
    const Original = window.Worker;
    window.Worker = class extends Original {
      constructor(url, options) {
        super(url, options);
        window.reader = this;
      }
    };
  });

/** Sends a poster (a Buffer) to the worker and collects its answer. */
export async function read(page, poster) {
  if (!(await page.evaluate(() => !!window.reader))) {
    // The page starts its worker with the first file. This one is no image, so it is refused at once.
    await page.getByLabel("Poster file").setInputFiles({ name: "none.png", mimeType: "image/png", buffer: Buffer.from("none") });
    await page.waitForFunction(() => !!window.reader);
  }
  return page.evaluate(    (poster) =>
      new Promise((resolve, reject) => {
        const id = 1000 + Math.floor(Math.random() * 1e9);
        const answer = { texts: [] };
        const hear = ({ data }) => {
          if (data.id !== id) return;
          if (data.step === "found") answer.boxes = data.boxes;
          if (data.step === "read") answer.texts.push(data.text);
          if (data.step === "done" || data.step === "failed") window.reader.removeEventListener("message", hear);
          if (data.step === "done") resolve({ ...answer, words: data.words, p: data.p, ms: data.ms });
          if (data.step === "failed") reject(new Error(data.reason));
        };
        window.reader.addEventListener("message", hear);
        window.reader.postMessage({ id, poster: new Blob([Uint8Array.from(atob(poster), (c) => c.charCodeAt(0))]) });
      }),
    poster.toString("base64"),
  );
}
