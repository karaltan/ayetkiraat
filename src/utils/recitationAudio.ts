export type ReciterId = 'alafasy' | 'husary' | 'abdulbasit' | 'minshawy';

export interface ReciterInfo {
  id: ReciterId;
  name: string;
  shortName: string;
  style: string;
  everyAyahFolder: string;
  fallbackFolder?: string;
  quranComMirror?: string;
}

export const RECITERS: ReciterInfo[] = [
  {
    id: 'alafasy',
    name: 'Mişari Raşid el-Afasi',
    shortName: 'Mişari el-Afasi',
    style: 'Murattel',
    everyAyahFolder: 'Alafasy_128kbps',
    quranComMirror: 'Alafasy',
  },
  {
    id: 'husary',
    name: 'Mahmud Halil el-Husarî',
    shortName: 'Halil el-Husarî (Talim)',
    style: 'Muallim / Talim',
    everyAyahFolder: 'Husary_Muallim_128kbps',
    fallbackFolder: 'Husary_128kbps',
  },
  {
    id: 'abdulbasit',
    name: 'Abdülbasit Abdüssamed',
    shortName: 'Abdülbasit',
    style: 'Murattel',
    everyAyahFolder: 'Abdul_Basit_Murattal_192kbps',
  },
  {
    id: 'minshawy',
    name: 'Muhammed Sıddık el-Minşâvî',
    shortName: 'Sıddık el-Minşâvî',
    style: 'Murattel',
    everyAyahFolder: 'Minshawy_Murattal_128kbps',
  },
];

export function getReciterById(id: ReciterId): ReciterInfo {
  return RECITERS.find((r) => r.id === id) ?? RECITERS[0];
}

function pad3(num: number): string {
  return String(num).padStart(3, '0');
}

/**
 * Returns ordered HTTPS MP3 URLs (primary + fallback mirrors) for the exact Surah and Ayah.
 */
export function getRecitationUrls(
  surahNumber: number,
  ayahNumber: number,
  reciterId: ReciterId,
): string[] {
  const reciter = getReciterById(reciterId);
  const code = `${pad3(surahNumber)}${pad3(ayahNumber)}.mp3`;
  const urls: string[] = [
    `https://everyayah.com/data/${reciter.everyAyahFolder}/${code}`,
  ];

  if (reciter.fallbackFolder) {
    urls.push(`https://everyayah.com/data/${reciter.fallbackFolder}/${code}`);
  }
  if (reciter.quranComMirror) {
    urls.push(`https://verses.quran.com/${reciter.quranComMirror}/mp3/${code}`);
  }
  // Always keep Alafasy on verses.quran.com as last-resort verified mirror
  const universalFallback = `https://verses.quran.com/Alafasy/mp3/${code}`;
  if (!urls.includes(universalFallback)) {
    urls.push(universalFallback);
  }

  return urls;
}
