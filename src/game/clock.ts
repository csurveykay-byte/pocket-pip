// The one game clock. Every system reads now() from here; the dev panel
// moves it with an offset that is kept in the save.
let offsetMs = 0;

export const clock = {
  now(): number {
    return Date.now() + offsetMs;
  },
  get offset(): number {
    return offsetMs;
  },
  setOffset(ms: number): void {
    offsetMs = ms;
  },
};
