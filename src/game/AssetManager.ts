import { BattleSheetId, CgId, CharacterVisualId, LocationId, PortraitId, SpritePose } from '../types';
import { SpriteRegistry } from './PixelRenderer';

import portraitAsepNormal from '../assets/portraits/asep_normal.png';
import portraitAsepSedih from '../assets/portraits/asep_sedih.png';
import portraitAsepTegas from '../assets/portraits/asep_tegas.png';
import portraitAsepTerluka from '../assets/portraits/asep_terluka.png';
import portraitSurniLembut from '../assets/portraits/surni_lembut.png';
import portraitSurniSedih from '../assets/portraits/surni_sedih.png';
import portraitSurniCemas from '../assets/portraits/surni_cemas.png';
import portraitSurniMenangis from '../assets/portraits/surni_menangis.png';
import portraitRaphaelHelm from '../assets/portraits/raphael_helm.png';
import portraitRaphaelAngkuh from '../assets/portraits/raphael_angkuh.png';
import portraitRaphaelMarah from '../assets/portraits/raphael_marah.png';
import portraitRaphaelKalap from '../assets/portraits/raphael_kalap.png';
import portraitNpcWarga from '../assets/portraits/npc_warga.png';
import portraitNpcPenjaga from '../assets/portraits/npc_penjaga.png';
import portraitNpcPelayan from '../assets/portraits/npc_pelayan.png';

import bgAlunAlun from '../assets/backgrounds/bg_alun_alun.png';
import bgTamanIstana from '../assets/backgrounds/bg_taman_istana.png';
import bgKoridorIstana from '../assets/backgrounds/bg_koridor_istana.png';
import bgBalairung from '../assets/backgrounds/bg_balairung.png';
import bgTerasFajar from '../assets/backgrounds/bg_teras_fajar.png';
import bgEndingAHill from '../assets/backgrounds/bg_ending_a_hill.png';

import cgPrologBayangan from '../assets/cg/cg_prolog_bayangan.png';
import cgTamanSenja from '../assets/cg/cg_taman_senja.png';
import cgCutinTekad from '../assets/cg/cg_cutin_tekad.png';
import cgCutinHelmPecah from '../assets/cg/cg_cutin_helm_pecah.png';
import cgCutinMahkotaPecah from '../assets/cg/cg_cutin_mahkota_pecah.png';
import cgSurniTerluka from '../assets/cg/cg_surni_terluka.png';
import cgRaphaelBerserk from '../assets/cg/cg_raphael_berserk.png';
import cgClashSplit from '../assets/cg/cg_clash_split.png';
import cgAsepLunge from '../assets/cg/cg_asep_lunge.png';
import cgRaphaelLunge from '../assets/cg/cg_raphael_lunge.png';
import cgMutualImpale from '../assets/cg/cg_mutual_impale.png';
import cgEndingA from '../assets/cg/cg_ending_a.png';
import cgEndingAHug from '../assets/cg/cg_ending_a_hug.png';
import cgEndingB from '../assets/cg/cg_ending_b.png';
import cgEndingC from '../assets/cg/cg_ending_c.png';
import cgEndingCArrest from '../assets/cg/cg_ending_c_arrest.png';
import cgEndingCEmbrace from '../assets/cg/cg_ending_c_embrace.png';
import cgEndingCRomance from '../assets/cg/cg_ending_c_romance.png';
import cgEndingDStandoff from '../assets/cg/cg_ending_d_standoff.png';
import cgEndingDStomp from '../assets/cg/cg_ending_d_stomp.png';
import cgEndingDSurniCry from '../assets/cg/cg_ending_d_surni_cry.png';

import spriteAsepIdle from '../assets/sprites/asep_idle.png';
import spriteAsepWalk1 from '../assets/sprites/asep_walk1.png';
import spriteAsepWalk2 from '../assets/sprites/asep_walk2.png';
import spriteSurniIdle from '../assets/sprites/surni_idle.png';
import spriteRaphaelHelmIdle from '../assets/sprites/raphael_helm_idle.png';
import spriteRaphaelUnmaskedIdle from '../assets/sprites/raphael_unmasked_idle.png';
import spriteWargaIdle from '../assets/sprites/warga_idle.png';
import spritePenjagaIdle from '../assets/sprites/penjaga_idle.png';
import spritePelayanIdle from '../assets/sprites/pelayan_idle.png';

export interface PortraitGalleryEntry {
  id: PortraitId;
  name: string;
  expression: string;
  status: 'final' | 'placeholder';
}

export interface PortraitGalleryGroup {
  title: string;
  subtitle: string;
  items: PortraitGalleryEntry[];
}

export const PORTRAIT_GALLERY_GROUPS: PortraitGalleryGroup[] = [
  {
    title: 'Asep',
    subtitle: 'Pengawal Istana',
    items: [
      { id: 'asep_normal', name: 'Asep', expression: 'Tenang', status: 'final' },
      { id: 'asep_sedih', name: 'Asep', expression: 'Murung', status: 'final' },
      { id: 'asep_tegas', name: 'Asep', expression: 'Tegas', status: 'final' },
      { id: 'asep_terluka', name: 'Asep', expression: 'Terluka', status: 'final' }
    ]
  },
  {
    title: 'Putri Surni',
    subtitle: 'Putri Bangsawan',
    items: [
      { id: 'surni_lembut', name: 'Putri Surni', expression: 'Lembut', status: 'final' },
      { id: 'surni_sedih', name: 'Putri Surni', expression: 'Sedih', status: 'final' },
      { id: 'surni_cemas', name: 'Putri Surni', expression: 'Cemas', status: 'final' },
      { id: 'surni_menangis', name: 'Putri Surni', expression: 'Menangis', status: 'final' }
    ]
  },
  {
    title: 'Panglima Raphael',
    subtitle: 'Panglima Istana',
    items: [
      { id: 'raphael_helm', name: 'Raphael', expression: 'Berhelm', status: 'final' },
      { id: 'raphael_angkuh', name: 'Raphael', expression: 'Angkuh', status: 'final' },
      { id: 'raphael_marah', name: 'Raphael', expression: 'Marah', status: 'final' },
      { id: 'raphael_kalap', name: 'Raphael', expression: 'Kalap', status: 'final' }
    ]
  },
  {
    title: 'Penghuni Istana & Alun-Alun',
    subtitle: 'Tokoh Pendukung',
    items: [
      { id: 'npc_warga', name: 'Warga', expression: 'Warga & Pedagang', status: 'final' },
      { id: 'npc_penjaga', name: 'Penjaga', expression: 'Rekan Pengawal', status: 'final' },
      { id: 'npc_pelayan', name: 'Pelayan', expression: 'Pelayan Keraton', status: 'final' }
    ]
  }
];

const PORTRAIT_URLS: Record<PortraitId, string> = {
  asep_normal: portraitAsepNormal,
  asep_sedih: portraitAsepSedih,
  asep_tegas: portraitAsepTegas,
  asep_terluka: portraitAsepTerluka,
  surni_lembut: portraitSurniLembut,
  surni_sedih: portraitSurniSedih,
  surni_cemas: portraitSurniCemas,
  surni_menangis: portraitSurniMenangis,
  raphael_helm: portraitRaphaelHelm,
  raphael_angkuh: portraitRaphaelAngkuh,
  raphael_marah: portraitRaphaelMarah,
  raphael_kalap: portraitRaphaelKalap,
  npc_warga: portraitNpcWarga,
  npc_penjaga: portraitNpcPenjaga,
  npc_pelayan: portraitNpcPelayan
};

const BACKGROUND_URLS: Partial<Record<LocationId, string>> = {
  alun_alun: bgAlunAlun,
  taman_istana: bgTamanIstana,
  koridor_istana: bgKoridorIstana,
  balairung: bgBalairung,
  teras_fajar: bgTerasFajar
};

const CG_URLS: Record<CgId, string> = {
  prolog_bayangan: cgPrologBayangan,
  taman_senja: cgTamanSenja,
  cutin_tekad: cgCutinTekad,
  cutin_helm_pecah: cgCutinHelmPecah,
  cutin_mahkota_pecah: cgCutinMahkotaPecah,
  surni_terluka: cgSurniTerluka,
  raphael_berserk: cgRaphaelBerserk,
  clash_split: cgClashSplit,
  asep_lunge: cgAsepLunge,
  raphael_lunge: cgRaphaelLunge,
  mutual_impale: cgMutualImpale,
  ending_a: cgEndingA,
  ending_a_hug: cgEndingAHug,
  ending_b: cgEndingB,
  ending_c: cgEndingC,
  ending_c_arrest: cgEndingCArrest,
  ending_c_embrace: cgEndingCEmbrace,
  ending_c_romance: cgEndingCRomance,
  ending_d_standoff: cgEndingDStandoff,
  ending_d_stomp: cgEndingDStomp,
  ending_d_surni_cry: cgEndingDSurniCry
};

type SpriteKey = `${CharacterVisualId}:${SpritePose}`;

const SPRITE_URLS: Partial<Record<SpriteKey, string>> = {
  'asep:idle': spriteAsepIdle,
  'asep:walk1': spriteAsepWalk1,
  'asep:walk2': spriteAsepWalk2,
  'surni:idle': spriteSurniIdle,
  'raphael:idle': spriteRaphaelHelmIdle,
  'raphael:unmasked': spriteRaphaelUnmaskedIdle,
  'warga:idle': spriteWargaIdle,
  'penjaga:idle': spritePenjagaIdle,
  'pelayan:idle': spritePelayanIdle
};

const BATTLE_SHEET_GLOB = import.meta.glob('../assets/sprites/battle/*.png', {
  eager: true,
  import: 'default'
}) as Record<string, string>;

const BATTLE_SHEET_URLS: Partial<Record<BattleSheetId, string>> = {};
for (const [path, url] of Object.entries(BATTLE_SHEET_GLOB)) {
  const match = /\/([^/]+)\.png$/i.exec(path);
  if (match) {
    BATTLE_SHEET_URLS[match[1] as BattleSheetId] = url;
  }
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Loads and serves pre-bundled character sprites, pixel backgrounds, and portrait URLs.
 */
export class AssetManager implements SpriteRegistry {
  private readonly sprites = new Map<SpriteKey, HTMLImageElement>();
  private readonly battleSheets = new Map<BattleSheetId, HTMLImageElement>();
  private readonly backgrounds = new Map<LocationId, HTMLImageElement>();
  private endingAHillBackground?: HTMLImageElement;

  public async preload(): Promise<void> {
    const tasks: Promise<void>[] = [];

    for (const [key, url] of Object.entries(SPRITE_URLS) as [SpriteKey, string][]) {
      tasks.push(
        loadImage(url).then((img) => {
          if (img) {
            this.sprites.set(key, img);
          }
        })
      );
    }

    for (const [sheetId, url] of Object.entries(BATTLE_SHEET_URLS) as [BattleSheetId, string][]) {
      tasks.push(
        loadImage(url).then((img) => {
          if (img) {
            this.battleSheets.set(sheetId, img);
          }
        })
      );
    }

    for (const [locId, url] of Object.entries(BACKGROUND_URLS) as [LocationId, string][]) {
      tasks.push(
        loadImage(url).then((img) => {
          if (img) {
            this.backgrounds.set(locId, img);
          }
        })
      );
    }

    tasks.push(
      loadImage(bgEndingAHill).then((img) => {
        if (img) {
          this.endingAHillBackground = img;
        }
      })
    );

    for (const url of Object.values(CG_URLS)) {
      tasks.push(
        loadImage(url).then(() => {
          // Pre-warmed in browser cache for instant Battle Cut-Ins and Ending CGs
        })
      );
    }

    await Promise.all(tasks);
  }

  public getCharacterSprite(
    visual: CharacterVisualId,
    pose: SpritePose = 'idle'
  ): HTMLImageElement | undefined {
    return this.sprites.get(`${visual}:${pose}`) ?? this.sprites.get(`${visual}:idle`);
  }

  public getBattleSheet(sheetId: BattleSheetId): HTMLImageElement | undefined {
    return this.battleSheets.get(sheetId);
  }

  public getLocationBackground(locationId: LocationId): HTMLImageElement | undefined {
    return this.backgrounds.get(locationId);
  }

  public getEndingAHillBackground(): HTMLImageElement | undefined {
    return this.endingAHillBackground;
  }

  public getPortraitUrl(id: PortraitId): string {
    return PORTRAIT_URLS[id];
  }

  public getCgUrl(id: CgId): string {
    return CG_URLS[id];
  }
}
