import { CLEvent } from '../data';
import { endOf, startOf } from './events';

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

/** Download an .ics calendar file for an event (works with Apple, Google and Outlook calendars). */
export function downloadIcs(e: CLEvent) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CampusLife//Prototype//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${e.id}@campuslife.prototype`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(startOf(e))}`,
    `DTEND:${stamp(endOf(e))}`,
    `SUMMARY:${esc(e.titleFull)}`,
    `LOCATION:${esc(e.venue)}`,
    `DESCRIPTION:${esc(e.shortDescription + '\n\nOrganizer: ' + e.organizer)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(e.title)} starts in 1 hour`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  downloadText(`${e.id}.ics`, lines.join('\r\n'), 'text/calendar');
}

export function downloadText(name: string, text: string, type = 'text/plain') {
  try {
    const blob = new Blob([text], { type });
    downloadBlob(name, blob);
  } catch {
    /* ignore */
  }
}
export function downloadBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function share(title: string, text: string): Promise<'shared' | 'copied' | 'none'> {
  const url = window.location.href;
  try {
    if (navigator.share) {
      await navigator.share({ title, text, url });
      return 'shared';
    }
  } catch {
    return 'none';
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    return 'copied';
  } catch {
    return 'none';
  }
}

export function openMaps(venue: string) {
  try {
    window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue + ', Bahrain')}`, '_blank', 'noopener');
  } catch {
    /* ignore */
  }
}
