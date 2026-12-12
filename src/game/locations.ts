import { LocationDef, LocationId } from '../types';

export const LOCATION_ORDER: LocationId[] = [
  'alun_alun',
  'taman_istana',
  'koridor_istana',
  'balairung'
];

export const LOCATIONS: Record<LocationId, LocationDef> = {
  alun_alun: {
    id: 'alun_alun',
    name: 'Alun-Alun Kerajaan',
    timeLabel: 'Sore',
    timeOfDay: 'sore',
    worldWidth: 960,
    groundY: 248,
    spawnX: 110,
    portals: [
      {
        id: 'to_taman',
        direction: 'right',
        xStart: 912,
        xEnd: 960,
        targetLocation: 'taman_istana',
        targetSpawnX: 74,
        targetFacing: 'right',
        label: 'Taman Istana'
      }
    ],
    npcs: [
      {
        id: 'warga_alun',
        name: 'Warga Alun-Alun',
        roleTitle: 'Warga Kerajaan',
        visual: 'warga',
        defaultPortrait: 'npc_warga',
        x: 340,
        facing: 'left',
        previewNote:
          'Warga Alun-Alun bersiap menyambut malam pengumuman pertunangan. Dialog lengkap & rumor kerajaan akan hadir di Tahap 3.'
      },
      {
        id: 'pedagang_sore',
        name: 'Pedagang Sore',
        roleTitle: 'Pedagang Pasar',
        visual: 'warga',
        defaultPortrait: 'npc_warga',
        x: 560,
        facing: 'left',
        previewNote:
          'Pedagang Sore merapikan lapaknya menjelang senja. Dialog cerita & pilihan akan aktif di Tahap 3.'
      },
      {
        id: 'penjaga_gerbang',
        name: 'Penjaga Gerbang',
        roleTitle: 'Prajurit Gerbang',
        visual: 'penjaga',
        defaultPortrait: 'npc_penjaga',
        x: 790,
        facing: 'left',
        previewNote:
          'Penjaga Gerbang berjaga menuju gerbang Taman Istana. Dialog penuh akan aktif di Tahap 3.'
      }
    ],
    props: [
      {
        id: 'poster_pengumuman',
        kind: 'poster',
        name: 'Papan Pengumuman',
        x: 215,
        promptLabel: 'Baca Pengumuman'
      }
    ]
  },
  taman_istana: {
    id: 'taman_istana',
    name: 'Taman Istana',
    timeLabel: 'Senja',
    timeOfDay: 'senja',
    worldWidth: 920,
    groundY: 248,
    spawnX: 74,
    portals: [
      {
        id: 'back_alun',
        direction: 'left',
        xStart: 0,
        xEnd: 46,
        targetLocation: 'alun_alun',
        targetSpawnX: 878,
        targetFacing: 'left',
        label: 'Alun-Alun'
      },
      {
        id: 'to_koridor',
        direction: 'right',
        xStart: 874,
        xEnd: 920,
        targetLocation: 'koridor_istana',
        targetSpawnX: 74,
        targetFacing: 'right',
        label: 'Koridor Istana'
      }
    ],
    npcs: [
      {
        id: 'putri_surni_taman',
        name: 'Putri Surni',
        roleTitle: 'Putri Bangsawan',
        visual: 'surni',
        defaultPortrait: 'surni_lembut',
        x: 540,
        facing: 'left',
        previewNote:
          'Putri Surni menatap kolam teratai di bawah langit senja. Adegan pengakuan & pilihan kunci akan aktif di Tahap 3.'
      }
    ],
    props: [
      {
        id: 'kolam_teratai',
        kind: 'lotus_pond',
        name: 'Kolam Teratai',
        x: 315,
        promptLabel: 'Tatap Kolam'
      }
    ]
  },
  koridor_istana: {
    id: 'koridor_istana',
    name: 'Koridor Istana',
    timeLabel: 'Malam',
    timeOfDay: 'malam',
    worldWidth: 960,
    groundY: 242,
    spawnX: 74,
    portals: [
      {
        id: 'back_taman',
        direction: 'left',
        xStart: 0,
        xEnd: 46,
        targetLocation: 'taman_istana',
        targetSpawnX: 840,
        targetFacing: 'left',
        label: 'Taman Istana'
      },
      {
        id: 'to_balairung',
        direction: 'right',
        xStart: 914,
        xEnd: 960,
        targetLocation: 'balairung',
        targetSpawnX: 74,
        targetFacing: 'right',
        label: 'Balairung Tahta'
      }
    ],
    npcs: [
      {
        id: 'pelayan_istana',
        name: 'Pelayan Istana',
        roleTitle: 'Pelayan Keraton',
        visual: 'pelayan',
        defaultPortrait: 'npc_pelayan',
        x: 380,
        facing: 'left',
        previewNote:
          'Pelayan Istana melangkah tergesa di antara cahaya obor. Dialog peringatan malam akan aktif di Tahap 3.'
      },
      {
        id: 'pengawal_malam',
        name: 'Pengawal Elit',
        roleTitle: 'Pengawal Elit Raphael',
        visual: 'pengawal_elit',
        defaultPortrait: 'npc_penjaga',
        x: 740,
        facing: 'left',
        previewNote:
          'Pengawal Elit kepercayaan Panglima Raphael berjaga ketat di depan pintu Balairung.'
      }
    ],
    props: [
      {
        id: 'surat_bersegel',
        kind: 'sealed_letter',
        name: 'Surat Bersegel',
        x: 560,
        promptLabel: 'Periksa Surat'
      }
    ]
  },
  balairung: {
    id: 'balairung',
    name: 'Balairung Tahta',
    timeLabel: 'Malam · Klimaks',
    timeOfDay: 'klimaks',
    worldWidth: 860,
    groundY: 232,
    spawnX: 74,
    portals: [
      {
        id: 'back_koridor',
        direction: 'left',
        xStart: 0,
        xEnd: 46,
        targetLocation: 'koridor_istana',
        targetSpawnX: 880,
        targetFacing: 'left',
        label: 'Koridor Istana'
      }
    ],
    npcs: [
      {
        id: 'panglima_raphael',
        name: 'Panglima Raphael',
        roleTitle: 'Panglima Istana',
        visual: 'raphael',
        defaultPortrait: 'raphael_helm',
        x: 520,
        facing: 'left',
        previewNote:
          'Panglima Raphael berdiri menghadang di aula tahta. Duel sinematik + QTE akan aktif di Tahap 4.'
      },
      {
        id: 'putri_surni_balairung',
        name: 'Putri Surni',
        roleTitle: 'Putri Bangsawan',
        visual: 'surni',
        defaultPortrait: 'surni_cemas',
        x: 645,
        facing: 'left',
        previewNote:
          'Putri Surni berdiri di dekat altar tahta dengan raut cemas. Klimaks cerita & 2 Sad Ending akan aktif di Tahap 4.'
      }
    ]
  },
  // Panggung sinematik Ending C (bukan lokasi eksplorasi; dipakai saat mode ending).
  teras_fajar: {
    id: 'teras_fajar',
    name: 'Teras Fajar',
    timeLabel: 'Fajar',
    timeOfDay: 'fajar',
    worldWidth: 560,
    groundY: 244,
    spawnX: 280,
    portals: [],
    npcs: []
  }
};
