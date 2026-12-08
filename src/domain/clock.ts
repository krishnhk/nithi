const pad = (n: number) => String(n).padStart(2, '0');
const d = new Date();
/** Today's date on the device (local time) as YYYY-MM-DD, read once when the app starts. */
export const TODAY = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
