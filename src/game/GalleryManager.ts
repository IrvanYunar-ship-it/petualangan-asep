import { BgmTrack, CgId, PortraitId } from '../types';

export type CharacterGalleryId =
  | 'asep'
  | 'surni'
  | 'raphael'
  | 'npc_warga'
  | 'npc_penjaga'
  | 'npc_pelayan';

export interface CharacterExpression {
  id: PortraitId;
  label: string;
}

export interface CharacterGalleryEntry {
  id: CharacterGalleryId;
  name: string;
  role: string;
  metaBadge: string;
  bio: string;
  quote: string;
  unlockHint: string;
  expressions: CharacterExpression[];
}

export type BgmTrackId = Exclude<BgmTrack, 'none'>;

export interface BgmGalleryEntry {
  id: BgmTrackId;
  number: string;
  title: string;
  scene: string;
  mood: string;
}

export const BGM_TRACK_ENTRIES: BgmGalleryEntry[] = [
  {
    id: 'title',
    number: '01',
    title: 'Mahkota yang Tak Pernah Kumiliki',
    scene: 'Layar Judul & Prolog',
    mood: 'Melankolis · Kotak Musik'
  },
  {
    id: 'alun_alun',
    number: '02',
    title: 'Sore di Alun-Alun',
    scene: 'Alun-Alun Kerajaan',
    mood: 'Hangat · Sore Hari'
  },
  {
    id: 'taman_istana',
    number: '03',
    title: 'Senja di Taman Istana',
    scene: 'Taman Istana',
    mood: 'Sendu · Intim'
  },
  {
    id: 'koridor_istana',
    number: '04',
    title: 'Langkah di Koridor Malam',
    scene: 'Koridor Istana',
    mood: 'Tegang · Malam'
  },
  {
    id: 'koridor_skirmish',
    number: '05',
    title: 'Benturan di Koridor Malam',
    scene: 'Koridor Istana · Duel Pengawal Elit',
    mood: 'Cepat · Pemanasan'
  },
  {
    id: 'battle',
    number: '06',
    title: 'Bentrokan di Balairung',
    scene: 'Duel Balairung · Fase 1',
    mood: 'Heroik · Intens'
  },
  {
    id: 'battle_intense',
    number: '07',
    title: 'Topeng yang Retak',
    scene: 'Duel Balairung · Fase 2',
    mood: 'Genting · Memuncak'
  },
  {
    id: 'battle_phase3',
    number: '08',
    title: 'Amarah Tanpa Kembali',
    scene: 'Duel Balairung · Fase 3',
    mood: 'Putus Asa · Berserk'
  },
  {
    id: 'ending_a',
    number: '09',
    title: 'Bayangan di Balik Altar',
    scene: 'Ending A — Pergi Tanpa Pamit',
    mood: 'Sunyi · Perpisahan'
  },
  {
    id: 'ending_b',
    number: '10',
    title: 'Darah di Atas Mahkota',
    scene: 'Ending B — Klimaks Tragedi',
    mood: 'Pilu · Tragedi'
  },
  {
    id: 'ending_b_requiem',
    number: '11',
    title: 'Requiem untuk yang Tersisa',
    scene: 'Ending B — Epilog & Kredit',
    mood: 'Khidmat · Duka'
  },
  {
    id: 'ending_c',
    number: '12',
    title: 'Fajar di Pelataran Istana',
    scene: 'Ending C — True Happy Ending',
    mood: 'Hangat · Harapan'
  }
];

export interface CgGalleryEntry {
  id: CgId;
  title: string;
  tag: string;
  caption: string;
  unlockHint: string;
}

export interface GalleryUnlockResult {
  newlyUnlocked: boolean;
  label?: string;
}

interface GallerySaveData {
  characters: CharacterGalleryId[];
  cgs: CgId[];
}

const STORAGE_KEY = 'kisah_asep_gallery_v1';

export const CHARACTER_GALLERY_ENTRIES: CharacterGalleryEntry[] = [
  {
    id: 'asep',
    name: 'Asep',
    role: 'Pengawal Istana',
    metaBadge: '180 cm · Protagonis',
    bio: 'Pengawal keraton biasa yang menjaga gerbang dan koridor istana. Meski langkahnya sering berat oleh kenyataan hidup dan jarak status sosial, tekadnya untuk melindungi orang yang ia kasihi tidak pernah padam.',
    quote: '“Aku bukan pangeran, bukan pula panglima. Aku hanya pengawal yang menepati janji.”',
    unlockHint: 'Terbuka sejak awal permainan',
    expressions: [
      { id: 'asep_normal', label: 'Tenang' },
      { id: 'asep_sedih', label: 'Murung' },
      { id: 'asep_tegas', label: 'Tegas' },
      { id: 'asep_terluka', label: 'Terluka' }
    ]
  },
  {
    id: 'surni',
    name: 'Putri Surni',
    role: 'Putri Bangsawan Keraton',
    metaBadge: '160 cm · Putri Bangsawan',
    bio: 'Putri bangsawan berhati lembut yang merindukan kebebasan di luar tembok istana. Di balik senyumnya yang tenang, tersimpan beban perjodohan dan kecemasan atas nasib Asep.',
    quote: '“Kalau saja dunia ini tidak mengukur cinta dari darah dan mahkota…”',
    unlockHint: 'Temui Putri Surni di dalam cerita',
    expressions: [
      { id: 'surni_lembut', label: 'Lembut' },
      { id: 'surni_sedih', label: 'Sedih' },
      { id: 'surni_cemas', label: 'Cemas' },
      { id: 'surni_menangis', label: 'Menangis' }
    ]
  },
  {
    id: 'raphael',
    name: 'Panglima Raphael',
    role: 'Panglima Tertinggi Istana',
    metaBadge: '183 cm · Rival',
    bio: 'Panglima perang kebanggaan kerajaan yang tak terkalahkan di medan laga. Berwibawa, angkuh, dan percaya penuh bahwa kehormatan serta kekuatan adalah segalanya bagi tahta.',
    quote: '“Pengawal rendahan tidak pantas berdiri di hadapan mahkota yang bukan miliknya.”',
    unlockHint: 'Hadapi Panglima Raphael di Istana',
    expressions: [
      { id: 'raphael_helm', label: 'Berhelm' },
      { id: 'raphael_angkuh', label: 'Angkuh' },
      { id: 'raphael_marah', label: 'Marah' },
      { id: 'raphael_kalap', label: 'Kalap' }
    ]
  },
  {
    id: 'npc_warga',
    name: 'Warga & Pedagang',
    role: 'Rakyat Alun-Alun',
    metaBadge: 'NPC · Alun-Alun',
    bio: 'Para penduduk dan pedagang yang meramaikan alun-alun kota kerajaan. Mereka menjadi saksi bisu kabar angin seputar perjodohan istana dan kehidupan rakyat jelata.',
    quote: '“Kabar dari balik tembok keraton selalu lebih cepat sampai daripada keadilan.”',
    unlockHint: 'Bicara dengan warga di Alun-Alun',
    expressions: [{ id: 'npc_warga', label: 'Siluet Warga' }]
  },
  {
    id: 'npc_penjaga',
    name: 'Penjaga Gerbang',
    role: 'Rekan Pengawal Keraton',
    metaBadge: 'NPC · Taman & Gerbang',
    bio: 'Sesama prajurit penjaga istana yang bertugas mengawasi gerbang dan taman keraton. Sebagian menghormati aturan tanpa banyak tanya, sebagian lain tahu beratnya posisi Asep.',
    quote: '“Jangan cari perkara di dalam balairung, Asep. Kau tahu siapa yang menunggu di sana.”',
    unlockHint: 'Bicara dengan penjaga di area Istana',
    expressions: [{ id: 'npc_penjaga', label: 'Siluet Penjaga' }]
  },
  {
    id: 'npc_pelayan',
    name: 'Pelayan Keraton',
    role: 'Abdi Dalem Istana',
    metaBadge: 'NPC · Koridor Istana',
    bio: 'Abdi dalem yang melayani keluarga bangsawan di koridor dan balairung istana. Mereka mengenal seluk-beluk tata krama keraton serta bisik-bisik di balik pintu tertutup.',
    quote: '“Putri Surni menunggu kabar, namun langkah di koridor ini selalu diawasi.”',
    unlockHint: 'Bicara dengan pelayan di Koridor Istana',
    expressions: [{ id: 'npc_pelayan', label: 'Siluet Pelayan' }]
  }
];

export const CG_GALLERY_ENTRIES: CgGalleryEntry[] = [
  {
    id: 'prolog_bayangan',
    title: 'Cinta dalam Diam',
    tag: 'PROLOG',
    caption:
      'Tiga tahun menjaga dari balik pilar pendopo. Cukup dekat untuk mengenali cemas di wajah Putri Surni, namun tak pernah cukup dekat untuk bersuara.',
    unlockHint: 'Mulai permainan dan saksikan Prolog'
  },
  {
    id: 'taman_senja',
    title: 'Pengakuan di Taman Senja',
    tag: 'ADEGAN TAMAN',
    caption:
      'Di tepi kolam teratai saat langit senja memudar, rahasia perjodohan dan perasaan yang lama dipendam akhirnya terucap.',
    unlockHint: 'Temui Putri Surni di Taman Istana'
  },
  {
    id: 'cutin_tekad',
    title: 'Tekad Pengawal Biasa',
    tag: 'CUT-IN JURUS',
    caption:
      'Momen ketika Asep memusatkan seluruh tekadnya di tengah duel Balairung, melancarkan tebasan balasan yang melampaui batas dirinya.',
    unlockHint: 'Gunakan jurus spesial Asep saat duel melawan Raphael'
  },
  {
    id: 'cutin_helm_pecah',
    title: 'Topeng yang Retak',
    tag: 'CUT-IN FASE 2',
    caption:
      'Helm perang berlapis emas milik Panglima Raphael akhirnya retak dan hancur, menyingkap amarah sejati di balik wibawa sang panglima.',
    unlockHint: 'Pecahkan pertahanan helm Raphael saat duel di Balairung'
  },
  {
    id: 'surni_terluka',
    title: 'Perisai Terakhir',
    tag: 'KLIMAKS ENDING B',
    caption:
      'Detik paling kelam di Balairung—Putri Surni berlari memotong tebasan terakhir Asep demi mencegahnya menjadi pembunuh.',
    unlockHint: 'Pilih tebasan akhir menuju Ending B'
  },
  {
    id: 'raphael_berserk',
    title: 'Amarah Tanpa Kembali',
    tag: 'FASE 3 · BERSERK',
    caption:
      'Raphael bangkit dengan mata menyala dan pedang gemetar oleh amarah—tak ada lagi panglima, hanya dendam yang tersisa.',
    unlockHint: 'Bangkitkan Fase 3 duel melawan Raphael di jalur Ending B'
  },
  {
    id: 'clash_split',
    title: 'Tatapan Terakhir',
    tag: 'FASE 3 · FINISHER',
    caption:
      'Dua tatapan beradu di balik garis tebasan. Tak ada yang mundur, tak ada yang berniat bertahan hidup.',
    unlockHint: 'Capai momen Finisher di akhir Fase 3 duel Ending B'
  },
  {
    id: 'mutual_impale',
    title: 'Saling Menembus',
    tag: 'KLIMAKS ENDING B',
    caption:
      'Golok Asep menembus dada Raphael, pedang Raphael menembus dada Asep—di detik yang sama, tanpa ada yang menang.',
    unlockHint: 'Saksikan benturan maut terakhir di Ending B'
  },
  {
    id: 'ending_a',
    title: 'Pergi Tanpa Pamit',
    tag: 'ENDING A · 1 / 4',
    caption:
      'Asep memilih mundur demi menjaga martabat dan keselamatan Putri Surni—melangkah pergi meninggalkan istana menuju cakrawala senja yang sunyi.',
    unlockHint: 'Selesaikan cerita melalui Ending A'
  },
  {
    id: 'ending_a_hug',
    title: 'Dekapan di Balairung',
    tag: 'ADEGAN ENDING A',
    caption:
      'Saat Asep melangkah meninggalkan Balairung, Raphael memeluk Putri Surni yang terisak—memastikan cinta mereka berakhir di balik tembok istana.',
    unlockHint: 'Saksikan adegan perpisahan Ending A'
  },
  {
    id: 'ending_b',
    title: 'Menang yang Percuma',
    tag: 'ENDING B · 2 / 4',
    caption:
      'Kemenangan yang dibayar terlalu mahal. Di atas lantai balairung yang dingin, mahkota dan cinta sama-sama runtuh tanpa pemenang sejati.',
    unlockHint: 'Selesaikan cerita melalui Ending B'
  },
  {
    id: 'ending_c',
    title: 'Fajar di Pelataran Istana',
    tag: 'ENDING C · 3 / 4',
    caption:
      'Kebohongan Raphael terbongkar tanpa pertumpahan darah sia-sia. Untuk pertama kalinya, Asep berdiri di samping Putri Surni menyambut pagi yang bebas.',
    unlockHint: 'Jujur pada Surni di Taman Senja & periksa Surat Bersegel di Koridor, lalu bongkar di Balairung'
  },
  {
    id: 'ending_d_stomp',
    title: 'Pengawal yang Bodoh',
    tag: 'ENDING D · 4 / 4',
    caption:
      'Pengkhianatan di hadapan para tamu yang membeku ketakutan—mahkota tidak pernah memberi tempat bagi pengawal yang melangkah terlalu jauh.',
    unlockHint: 'Pilih turun ke istana di bukit Ending A dan capai puncak Ending D'
  }
];

const PORTRAIT_TO_CHARACTER: Record<PortraitId, CharacterGalleryId> = {
  asep_normal: 'asep',
  asep_sedih: 'asep',
  asep_tegas: 'asep',
  asep_terluka: 'asep',
  surni_lembut: 'surni',
  surni_sedih: 'surni',
  surni_cemas: 'surni',
  surni_menangis: 'surni',
  raphael_helm: 'raphael',
  raphael_angkuh: 'raphael',
  raphael_marah: 'raphael',
  raphael_kalap: 'raphael',
  npc_warga: 'npc_warga',
  npc_penjaga: 'npc_penjaga',
  npc_pelayan: 'npc_pelayan'
};

export class GalleryManager {
  private unlockedCharacters = new Set<CharacterGalleryId>(['asep']);
  private unlockedCgs = new Set<CgId>();

  constructor() {
    this.load();
  }

  public isCharacterUnlocked(id: CharacterGalleryId): boolean {
    return this.unlockedCharacters.has(id);
  }

  public isCgUnlocked(id: CgId): boolean {
    return this.unlockedCgs.has(id);
  }

  public unlockCharacterByPortrait(portraitId: PortraitId): GalleryUnlockResult {
    const charId = PORTRAIT_TO_CHARACTER[portraitId];
    if (!charId || this.unlockedCharacters.has(charId)) {
      return { newlyUnlocked: false };
    }
    this.unlockedCharacters.add(charId);
    this.save();
    const entry = CHARACTER_GALLERY_ENTRIES.find((item) => item.id === charId);
    return {
      newlyUnlocked: true,
      label: entry ? entry.name : charId
    };
  }

  public unlockCg(cgId: CgId): GalleryUnlockResult {
    if (this.unlockedCgs.has(cgId)) {
      return { newlyUnlocked: false };
    }
    this.unlockedCgs.add(cgId);
    this.save();
    const entry = CG_GALLERY_ENTRIES.find((item) => item.id === cgId);
    return {
      newlyUnlocked: true,
      label: entry ? entry.title : cgId
    };
  }

  public getCounts(): {
    charactersUnlocked: number;
    charactersTotal: number;
    cgsUnlocked: number;
    cgsTotal: number;
    totalUnlocked: number;
    totalAll: number;
  } {
    const charactersUnlocked = CHARACTER_GALLERY_ENTRIES.filter((c) =>
      this.unlockedCharacters.has(c.id)
    ).length;
    const cgsUnlocked = CG_GALLERY_ENTRIES.filter((cg) => this.unlockedCgs.has(cg.id)).length;
    return {
      charactersUnlocked,
      charactersTotal: CHARACTER_GALLERY_ENTRIES.length,
      cgsUnlocked,
      cgsTotal: CG_GALLERY_ENTRIES.length,
      totalUnlocked: charactersUnlocked + cgsUnlocked,
      totalAll: CHARACTER_GALLERY_ENTRIES.length + CG_GALLERY_ENTRIES.length
    };
  }

  private load(): void {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw) as Partial<GallerySaveData>;
      if (Array.isArray(parsed.characters)) {
        for (const id of parsed.characters) {
          if (CHARACTER_GALLERY_ENTRIES.some((entry) => entry.id === id)) {
            this.unlockedCharacters.add(id);
          }
        }
      }
      if (Array.isArray(parsed.cgs)) {
        for (const id of parsed.cgs) {
          if (CG_GALLERY_ENTRIES.some((entry) => entry.id === id)) {
            this.unlockedCgs.add(id);
          }
        }
      }
    } catch {
      // Ignore malformed or blocked localStorage
    }
  }

  private save(): void {
    try {
      const data: GallerySaveData = {
        characters: Array.from(this.unlockedCharacters),
        cgs: Array.from(this.unlockedCgs)
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota or private mode errors
    }
  }
}
