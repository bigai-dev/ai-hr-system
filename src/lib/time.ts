// The database stores timestamps as UTC text like "2026-12-02 08:35:38" with
// no timezone marker. Browsers read that as LOCAL time, which made everything
// look 8 hours older in Malaysia. Always parse stored timestamps through here.
export function parseDbTime(s: string | null | undefined): Date {
  if (!s) return new Date(NaN);
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(s)) {
    return new Date(s.replace(' ', 'T') + 'Z');
  }
  return new Date(s);
}
