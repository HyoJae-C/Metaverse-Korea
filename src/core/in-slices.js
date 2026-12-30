// A long piece of work done a few ms at a time, so frames are drawn in between:
// the first seconds on the street are when everything else is being made too.
// gen: a generator that yields wherever it may be stopped. Resolves to what it returns.
export async function inSlices(gen, ms = 4) {
  for (;;) {
    const end = performance.now() + ms;
    let r;
    do r = gen.next(); while (!r.done && performance.now() < end);
    if (r.done) return r.value;
    await new Promise((ok) => setTimeout(ok, 8));
  }
}
