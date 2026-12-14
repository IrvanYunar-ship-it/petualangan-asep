import { DialogueChoice, DialogueLine, EndingId, StoryFlags } from '../types';

export function createInitialFlags(): StoryFlags {
  return {
    heardAlunRumor: false,
    spokeToPenjaga: false,
    talkedToSurni: false,
    confessedInGarden: false,
    spokeToPelayan: false,
    passedKoridorGuard: false,
    raphaelUnmasked: false,
    qteSuccessCount: 0,
    inspectedPoster: false,
    inspectedPond: false,
    inspectedLetter: false,
    endingDRoute: false
  };
}

export const PROLOG_LINES: readonly string[] = [
  'Namaku Asep. Cuma pengawal rendahan yang biasa jaga di sudut istana.',
  'Sudah tiga tahun aku mengawal Putri Surni dari belakang. Cukup dekat untuk tahu kapan dia sedang cemas, tapi tak pernah cukup dekat untuk ikut campur.',
  'Sore ini lonceng alun-alun berbunyi mendadak. Kabarnya, malam ini pertunangan Putri Surni dan Panglima Raphael langsung diumumkan.'
];

export function getNpcDialogue(
  npcId: string,
  flags: StoryFlags,
  onSelectEnding?: (ending: EndingId) => void
): DialogueLine[] {
  switch (npcId) {
    case 'warga_alun':
      return [
        {
          speaker: 'Warga',
          roleTitle: 'Penduduk Alun-Alun',
          portrait: 'npc_warga',
          side: 'right',
          voicePitch: 'npc',
          text: 'Lentera istana dipasang mendadak begini. Kemarin perasaan belum ada kabar pesta apa-apa.'
        },
        {
          speaker: 'Asep',
          roleTitle: 'Pengawal Istana',
          portrait: 'asep_normal',
          side: 'left',
          voicePitch: 'asep',
          text: 'Katanya malam ini pengumuman pertunangan Putri Surni sama Panglima Raphael, Pak.'
        },
        {
          speaker: 'Warga',
          roleTitle: 'Penduduk Alun-Alun',
          portrait: 'npc_warga',
          side: 'right',
          voicePitch: 'npc',
          text: 'Cepat amat. Biasanya keluarga Putri Surni selalu kabari orang kampung dulu. Sekarang gerbangnya malah dijaga ketat.'
        }
      ];

    case 'pedagang_sore':
      return [
        {
          speaker: 'Pedagang',
          roleTitle: 'Pedagang Pasar',
          portrait: 'npc_warga',
          side: 'right',
          voicePitch: 'npc',
          text: 'Eh, Asep. Sini sebentar... semalam aku lihat kereta ayah Putri Surni digiring pengawal ke dalam istana. Tengah malam persis.'
        },
        {
          speaker: 'Asep',
          roleTitle: 'Pengawal Istana',
          portrait: 'asep_tegas',
          side: 'left',
          voicePitch: 'asep',
          text: 'Tengah malam? Memangnya ada perkara apa?'
        },
        {
          speaker: 'Pedagang',
          roleTitle: 'Pedagang Pasar',
          portrait: 'npc_warga',
          side: 'right',
          voicePitch: 'npc',
          text: 'Dituduh pengkhianat, katanya ada surat bersegel. Tapi anak buahku di gudang bilang segel itu malah mirip punya ruang kerja Panglima Raphael.',
          onEnter: () => {
            flags.heardAlunRumor = true;
          }
        },
        {
          speaker: 'Asep',
          portrait: 'asep_sedih',
          side: 'left',
          voicePitch: 'asep',
          text: '(Pantas saja pertunangannya mendadak. Raphael menyandera nama keluarga Surni.)'
        }
      ];

    case 'penjaga_gerbang':
      return flags.spokeToPenjaga
        ? [
            {
              speaker: 'Penjaga Gerbang',
              roleTitle: 'Rekan Pengawal',
              portrait: 'npc_penjaga',
              side: 'right',
              voicePitch: 'npc',
              text: 'Gerbang taman belum kukunci. Kalau mau ketemu Putri Surni, cepetan mumpung belum gelap.'
            }
          ]
        : [
            {
              speaker: 'Penjaga Gerbang',
              roleTitle: 'Rekan Pengawal',
              portrait: 'npc_penjaga',
              side: 'right',
              voicePitch: 'npc',
              text: 'Sep? Jadwal jaga kita kan masih jam delapan. Mau ngapain ke taman?'
            },
            {
              speaker: 'Asep',
              roleTitle: 'Pengawal Istana',
              portrait: 'asep_normal',
              side: 'left',
              voicePitch: 'asep',
              text: flags.heardAlunRumor
                ? 'Aku dengar kabar nggak beres soal ayah Putri Surni. Aku cuma mau cek keadaan beliau sebentar.'
                : 'Tadi aku lihat Putri Surni jalan sendirian ke taman. Aku mau pastikan beliau baik-baik saja.'
            },
            {
              speaker: 'Penjaga Gerbang',
              roleTitle: 'Rekan Pengawal',
              portrait: 'npc_penjaga',
              side: 'right',
              voicePitch: 'npc',
              text: 'Ya sudah, masuk sana. Tiga tahun kerja bareng, aku hafal kok kenapa kamu selalu repot soal dia. Hati-hati saja.',
              onEnter: () => {
                flags.spokeToPenjaga = true;
              }
            }
          ];

    case 'putri_surni_taman':
      return [
        {
          speaker: 'Putri Surni',
          roleTitle: 'Putri Bangsawan',
          portrait: 'surni_lembut',
          side: 'right',
          voicePitch: 'surni',
          text: 'Asep? Sudah hampir magrib. Bukannya semua pengawal disuruh kumpul di aula depan?'
        },
        {
          speaker: 'Asep',
          roleTitle: 'Pengawal Istana',
          portrait: 'asep_normal',
          side: 'left',
          voicePitch: 'asep',
          text: 'Putri... tangan Anda dingin sekali. Pertunangan malam ini benar-benar mau Anda sendiri?'
        },
        {
          speaker: 'Putri Surni',
          roleTitle: 'Putri Bangsawan',
          portrait: 'surni_sedih',
          side: 'right',
          voicePitch: 'surni',
          text: 'Jangan tanya begitu, Sep. Raphael pegang surat yang bisa bikin ayahku dihukum mati besok pagi. Kalau aku menolak, keluargaku habis.'
        },
        {
          speaker: 'Asep',
          roleTitle: 'Pengawal Istana',
          portrait: 'asep_sedih',
          side: 'left',
          voicePitch: 'asep',
          text: 'Jadi kabar di luar itu benar... Kenapa Anda diam saja? Selama ini aku...'
        },
        {
          speaker: 'Putri Surni',
          roleTitle: 'Putri Bangsawan',
          portrait: 'surni_cemas',
          side: 'right',
          voicePitch: 'surni',
          text: 'Asep? Kamu kenapa? Suaramu sampai gemetar begitu.'
        },
        {
          speaker: 'Asep',
          portrait: 'asep_sedih',
          side: 'left',
          voicePitch: 'asep',
          cgBackdrop: 'taman_senja',
          text: '(Kalau tidak sekarang, mungkin aku tak akan pernah punya kesempatan lagi.)',
          choices: [
            {
              id: 'confess',
              text: 'Akui perasaanmu ke Surni.',
              onSelect: () => {
                flags.confessedInGarden = true;
                flags.talkedToSurni = true;
              },
              nextLines: [
                {
                  speaker: 'Asep',
                  roleTitle: 'Pengawal Istana',
                  portrait: 'asep_sedih',
                  side: 'left',
                  voicePitch: 'asep',
                  text: 'Tiga tahun aku berdiri di depan pintu kamar Anda, itu bukan cuma karena tugas. Aku mencintai Anda, Surni. Meski aku tahu diri siapa aku.'
                },
                {
                  speaker: 'Putri Surni',
                  roleTitle: 'Putri Bangsawan',
                  portrait: 'surni_menangis',
                  side: 'right',
                  voicePitch: 'surni',
                  text: 'Kenapa baru bilang sekarang, Sep? Besok aku sudah harus berdiri di samping orang lain...'
                },
                {
                  speaker: 'Asep',
                  roleTitle: 'Pengawal Istana',
                  portrait: 'asep_tegas',
                  side: 'left',
                  voicePitch: 'asep',
                  text: 'Aku nggak minta balasan apa-apa. Aku cuma nggak terima Anda dipaksa nikah sama orang licik kayak Raphael.'
                },
                {
                  speaker: 'Putri Surni',
                  roleTitle: 'Putri Bangsawan',
                  portrait: 'surni_menangis',
                  side: 'right',
                  voicePitch: 'surni',
                  text: 'Dengar... lonceng aula sudah bunyi. Pengawal Raphael pasti sudah nyari aku. Aku harus masuk ke Balairung sekarang, Sep. Tolong jangan nekat.'
                }
              ]
            },
            {
              id: 'hold_back',
              text: 'Tahan dulu. Jangan bikin dia makin berat.',
              onSelect: () => {
                flags.confessedInGarden = false;
                flags.talkedToSurni = true;
              },
              nextLines: [
                {
                  speaker: 'Asep',
                  roleTitle: 'Pengawal Istana',
                  portrait: 'asep_normal',
                  side: 'left',
                  voicePitch: 'asep',
                  text: 'Bukan apa-apa, Putri. Sebagai pengawal, melihat Anda ditekan begini jelas bikin saya nggak tenang.'
                },
                {
                  speaker: 'Putri Surni',
                  roleTitle: 'Putri Bangsawan',
                  portrait: 'surni_sedih',
                  side: 'right',
                  voicePitch: 'surni',
                  text: 'Kamu selalu bilang begitu, Sep. Bilang nggak apa-apa, padahal mukamu nggak pernah bisa bohong.'
                },
                {
                  speaker: 'Putri Surni',
                  roleTitle: 'Putri Bangsawan',
                  portrait: 'surni_menangis',
                  side: 'right',
                  voicePitch: 'surni',
                  text: 'Lonceng aula sudah bunyi. Aku harus masuk ke Balairung sekarang sebelum Raphael curiga. Pulanglah, Sep. Jangan ikut campur.'
                }
              ]
            }
          ]
        }
      ];

    case 'pelayan_istana':
      return [
        {
          speaker: 'Pelayan Istana',
          roleTitle: 'Pelayan Keraton',
          portrait: 'npc_pelayan',
          side: 'right',
          voicePitch: 'npc',
          text: 'Mas Asep? Jangan keras-keras... barusan Putri Surni baru saja lewat sini diantar pengawal.'
        },
        {
          speaker: 'Asep',
          roleTitle: 'Pengawal Istana',
          portrait: 'asep_tegas',
          side: 'left',
          voicePitch: 'asep',
          text: 'Langsung dibawa ke Balairung?'
        },
        {
          speaker: 'Pelayan Istana',
          roleTitle: 'Pelayan Keraton',
          portrait: 'npc_pelayan',
          side: 'right',
          voicePitch: 'npc',
          text: 'Iya, wajah beliau pucat sekali. Panglima Raphael juga nyuruh semua pengawal luar ditarik dari sayap timur. Mas jangan cari gara-gara ya.',
          onEnter: () => {
            flags.spokeToPelayan = true;
          }
        }
      ];

    case 'pengawal_malam':
      return flags.passedKoridorGuard
        ? [
            {
              speaker: 'Pengawal Elit',
              roleTitle: 'Pengawal Elit Raphael',
              portrait: 'npc_penjaga',
              side: 'right',
              voicePitch: 'npc',
              text: 'Cukup... tombakku saja nggak sanggup menahanmu. Pintu Balairung ada di kanan, tapi di dalam sana ada Panglima Raphael sendiri.'
            }
          ]
        : getKoridorGuardIntroLines(flags);

    case 'panglima_raphael':
    case 'putri_surni_balairung':
      if (onSelectEnding) {
        return getBattleFinalChoiceLines(flags, onSelectEnding);
      }
      return [];

    default:
      return [];
  }
}

export function getBattleIntroLines(): DialogueLine[] {
  return [
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_helm',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Berani juga pengawal kelas bawah nyelonong masuk ke acara pertunanganku. Salah pintu, Asep?'
    },
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_cemas',
      side: 'right',
      voicePitch: 'surni',
      text: 'Asep, berhenti! Dia pakai zirah lengkap, kamu nggak bakal kuat melawannya!'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_tegas',
      side: 'left',
      voicePitch: 'asep',
      text: 'Lepaskan Surni dan serahkan surat palsu itu, Raphael. Kamu cuma memanfaatkan nyawa ayahnya.'
    },
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_helm',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Cerewet. Kalau segitu ingin merebutnya dari sini, cabut golokmu.'
    }
  ];
}

export function getBattleUnmaskLines(flags: StoryFlags): DialogueLine[] {
  return [
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_cemas',
      side: 'right',
      voicePitch: 'surni',
      text: 'Helmnya pecah...!'
    },
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_angkuh',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Lumayan juga. Nggak kusangka pengawal berkacamata macam kamu bisa baca gerakanku.'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_tegas',
      side: 'left',
      voicePitch: 'asep',
      text: flags.confessedInGarden
        ? 'Aku sudah janji nggak bakal diam saja lihat Surni kamu tekan begini.'
        : 'Sudah cukup, Raphael. Hentikan permainan kotor ini.'
    },
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_kalap',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Jangan besar kepala! Surat itu masih ada di sakuku. Sekali kukasih ke raja, keluarga Surni tamat malam ini juga!'
    }
  ];
}

export function canUnlockEndingC(flags: StoryFlags): boolean {
  return Boolean(flags.confessedInGarden && flags.inspectedLetter);
}

export function getBattleFinalChoiceLines(
  flags: StoryFlags,
  onSelectEnding: (ending: EndingId) => void
): DialogueLine[] {
  const unlockC = canUnlockEndingC(flags);
  const choices: DialogueChoice[] = [
    {
      id: 'ending_a',
      text: 'Jatuhkan golok.',
      onSelect: () => onSelectEnding('ending_a')
    },
    {
      id: 'ending_b',
      text: 'Tebas Raphael.',
      onSelect: () => onSelectEnding('ending_b')
    }
  ];

  if (unlockC) {
    choices.push({
      id: 'ending_c',
      text: 'Bongkar kebohongan Raphael dengan surat palsu.',
      sublabel: '✦ Bukti & Hati Terpenuhi · True Ending',
      onSelect: () => onSelectEnding('ending_c')
    });
  }

  return [
    {
      speaker: 'Asep',
      portrait: 'asep_tegas',
      side: 'left',
      voicePitch: 'asep',
      text: unlockC
        ? '(Salinan surat palsu dari koridor masih di sakuku, dan Surni percaya padaku. Aku nggak perlu menjatuhkan golok atau menumpahkan darahnya.)'
        : flags.qteSuccessCount >= 2
          ? '(Golokku tepat di depan lehernya. Satu tebasan lagi dia tumbang... tapi surat itu masih di sakunya.)'
          : '(Tanganku mulai gemetar, tapi celahnya terbuka tepat di depanku. Kalau dia jatuh sekarang, gimana nasib keluarga Surni?)',
      choices
    }
  ];
}

export function getEndingABalairungLines(): DialogueLine[] {
  return [
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_sedih',
      side: 'left',
      voicePitch: 'asep',
      text: '...Kalau menang di sini artinya keluargamu habis besok pagi, aku mundur saja.'
    },
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_menangis',
      side: 'right',
      voicePitch: 'surni',
      text: 'Asep! Jangan turunkan senjatamu! Jangan ngalah cuma gara-gara aku!'
    },
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_angkuh',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Bagus, masih punya akal rupanya. Pengawal! Buang dia ke luar perbatasan dan pastikan dia nggak pernah balik lagi.'
    }
  ];
}

export interface EndingADepartSubtitles {
  surniLine: string;
  asepLine: string;
}

export function getEndingADepartSubtitles(flags: StoryFlags): EndingADepartSubtitles {
  return {
    surniLine: flags.confessedInGarden
      ? 'Asep... jangan pergi... tolong jangan tinggalin aku...'
      : 'Asep... jangan pergi...',
    asepLine: flags.confessedInGarden
      ? 'Maafkan aku, Surni... hiduplah dengan selamat.'
      : 'Maafkan aku, Putri Surni... hanya ini jalan agar keluargamu selamat.'
  };
}

export function getEndingAHillLines(
  flags: StoryFlags,
  onChooseStorm?: () => void
): DialogueLine[] {
  return [
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: 'Beberapa bulan lewat sejak malam itu. Dari bukit berkabut di luar perbatasan, menara istana cuma kelihatan samar.'
    },
    {
      speaker: 'Asep',
      side: 'center',
      voicePitch: 'asep',
      text: flags.confessedInGarden
        ? 'Loncengnya bunyi juga akhirnya. Semoga dari jendela atas sana, kamu sempat lihat ke arah sini, Surni.'
        : 'Lonceng pernikahannya kedengaran sampai sini. Setidaknya keluargamu selamat, dan kamu masih aman di sana.'
    },
    {
      speaker: 'Asep',
      side: 'center',
      voicePitch: 'asep',
      text: 'Selamat tinggal, Putri Surni.',
      choices: [
        {
          id: 'ending_a_accept',
          text: 'Terima nasib. Biarkan lonceng itu berbunyi.'
        },
        {
          id: 'ending_d_storm',
          text: 'Turun ke istana. Hentikan pernikahan itu.',
          sublabel: '☠ Jalur Gelap · tak ada jalan kembali',
          onSelect: onChooseStorm
        }
      ]
    }
  ];
}

export function getEndingDIntroLines(flags: StoryFlags): DialogueLine[] {
  return [
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: 'Asep menuruni bukit berkabut dengan napas memburu. Malam itu juga, pintu megah Balairung Tahta dijebol paksa oleh langkahnya yang basah oleh embun dan amarah.'
    },
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: flags.confessedInGarden
        ? 'Di bawah lengkung bunga dan lentera emas, para tamu bangsawan menoleh serentak. Di altar, Putri Surni berdiri dalam gaun pengantin putih—senyumnya padam sejak pengakuan di Taman Senja.'
        : 'Di bawah lengkung bunga dan lentera emas, para tamu bangsawan menoleh serentak. Di altar, Putri Surni berdiri kaku dalam gaun pengantin putih di samping Raphael.'
    },
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_angkuh',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Baru saja hendak kuangkat gelas penghormatan di bawah jamang pengantinku... dan tikus pengasingan ini berani menerobos masuk ke pernikahanku?'
    },
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_cemas',
      side: 'right',
      voicePitch: 'surni',
      text: flags.confessedInGarden
        ? 'Asep...?! Kenapa kamu nekat balik ke sini?! Kalau kamu ditangkap sekarang, semua pengorbananmu kemarin sia-sia!'
        : 'Asep...?! Kenapa kamu kembali ke istana?! Di sini penuh pengawal elit!'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_tegas',
      side: 'left',
      voicePitch: 'asep',
      text: 'Aku sudah pernah memilih mundur sekali, Surni. Tapi waktu dengar lonceng sialan itu berbunyi dari bukit, aku sadar aku nggak bisa membiarkanmu terjebak seumur hidup bersamanya!'
    },
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_marah',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Pengawal elit! Pengkhianat rendahan ini mengotori ikrar suci dan lantai pestaku. Kepung dan tebas dia di tempat!'
    }
  ];
}

export function getEndingDQteVictoryLines(): DialogueLine[] {
  return [
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_tegas',
      side: 'left',
      voicePitch: 'asep',
      text: 'Minggir... semuanya... MINGGIR!'
    },
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: 'Empat pengawal elit tumbang bersimbah luka di atas karpet merah. Para tamu bangsawan surut merapat ke pilar dalam diam yang mencekam.'
    }
  ];
}

export function getEndingDDuelIntroLines(): DialogueLine[] {
  return [
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_angkuh',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Berani sekali... pengawal rendahan menodai hari pernikahanku dan mengotori jamang pengantin di dahiku.'
    },
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_cemas',
      side: 'right',
      voicePitch: 'surni',
      text: 'Asep, berhenti! Semua prajurit dan bangsawan ada di sini—jangan paksakan dirimu!'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_tegas',
      side: 'left',
      voicePitch: 'asep',
      text: 'Aku sudah merelakanmu sekali, Surni. Aku nggak sanggup dengar lonceng itu lagi tanpa melakukan apa-apa.'
    },
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_marah',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Kalau begitu, matilah di karpet pestaku sendiri.'
    },
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_marah',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Pesta dan ikrarku sudah kau kotori... tak perlu lagi aku menahan murka di balik jamang pengantin ini!'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_tegas',
      side: 'left',
      voicePitch: 'asep',
      text: 'Lepas mahkota kebanggaanmu itu kalau berani. Aku akan menghentikanmu—demi Surni!'
    }
  ];
}

export function getEndingDStandoffLines(flags: StoryFlags): DialogueLine[] {
  return [
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: 'Pedang emas Raphael terlempar ke marmer Balairung. Asep mengarahkan ujung goloknya tepat di depan leher sang panglima yang dipaksa berlutut.'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_tegas',
      side: 'left',
      voicePitch: 'asep',
      text: 'Cukup sampai di sini, Raphael! Pesta ini selesai—kau takkan memaksa Surni lagi!'
    },
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_angkuh',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Heh… kau pikir dengan menjatuhkanku di depan para tamu, semuanya beres? Lihat sekelilingmu, pengawal bodoh.'
    },
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_cemas',
      side: 'right',
      voicePitch: 'surni',
      text: flags.confessedInGarden
        ? 'Asep! Jangan lengah—pedangnya masih di dekatnya! Ayo cepat pergi dari sini!'
        : 'Asep! Tolong jangan paksakan lagi—kita harus segera keluar dari Balairung!'
    }
  ];
}

export function getEndingDHumiliationLines(flags: StoryFlags): DialogueLine[] {
  return [
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: 'Bilah emas itu ditarik paksa dari punggung Asep hingga tubuhnya terbanting keras ke marmer altar. Sebelum ia sempat menarik napas, sepatu bot berpelat baja milik Raphael menghantam dan menekan punggung Asep yang bersimbah darah ke marmer dingin hingga kacamatanya retak.'
    },
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_kalap',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Lihat baik-baik di mana tempatmu yang sebenarnya, pengawal bodoh! Kau pikir keberanian murahanmu cukup untuk merebut putri bangsawan dari takhtaku?!'
    },
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: 'Raphael menekan punggung Asep makin dalam ke marmer dingin di hadapan seluruh isi Balairung, sementara pecahan kacamatanya ikut tergilas. Para tamu bangsawan membeku dalam diam yang penuh ketakutan—tak seorang pun berani bersuara, bergerak, ataupun menolong.'
    },
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_menangis',
      side: 'right',
      voicePitch: 'surni',
      text: 'Hentikan, Raphael! Lepaskan dia—kumohon, dia sudah kalah! Jangan siksa dia lagi!'
    },
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_angkuh',
      side: 'right',
      voicePitch: 'raphael',
      text: flags.confessedInGarden
        ? 'Dengar tangisan pengantinmu itu, Asep? Pengakuan cintamu di taman kemarin nggak berarti apa-apa di hadapan darah dan mahkota. Surni milikku—dan kau cuma sampah di bawah sepatuku.'
        : 'Lihat pengantinmu memohon demi nyawamu yang menyedihkan itu, Asep. Kau mengacaukan pernikahanku dengan lengah—dan sekarang kau cuma sampah di bawah sepatuku.'
    },
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_angkuh',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Bunyikan lagi loncengnya. Pesta ini belum selesai.'
    }
  ];
}

export function getEndingDFailLines(reason: 'qte' | 'duel', flags?: StoryFlags): DialogueLine[] {
  const raphaelPortrait = reason === 'qte' && !flags?.raphaelUnmasked
    ? 'raphael_marah'
    : flags?.raphaelUnmasked
      ? 'raphael_kalap'
      : 'raphael_angkuh';

  return [
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: raphaelPortrait,
      side: 'right',
      voicePitch: 'raphael',
      text:
        reason === 'qte'
          ? 'Baru dihadang para pengawalku saja sudah tumbang? Menyedihkan sekali.'
          : 'Sudah kubilang, karpet pesta ini hanya akan jadi kuburanmu, pengawal rendahan.'
    },
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text:
        reason === 'qte'
          ? 'Tebasan para pengawal elit mematahkan pertahanan Asep. Tubuhnya ambruk tak bernyawa di atas karpet merah Balairung sementara jeritan Surni memecah kesunyian aula.'
          : 'Golok Asep terlepas dari genggaman yang membeku. Tubuhnya rubuh tak bernyawa di atas marmer Balairung, disambut isak tangis Putri Surni dari tepi altar.'
    },
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text:
        reason === 'qte'
          ? 'Namun sisa tekad di dadanya masih menyala—cukup untuk mengulang langkah ini dari awal, menghadapi para pengawal sekali lagi.'
          : 'Namun sisa tekad di dadanya masih menyala—cukup untuk mengulang langkah ini dari awal duel, menghadapi Raphael sekali lagi.'
    }
  ];
}

export function getEndingBClashLines(): DialogueLine[] {
  return [
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_tegas',
      side: 'left',
      voicePitch: 'asep',
      text: 'Cukup, Raphael! Hidup Surni bukan milikmu!'
    },
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_cemas',
      side: 'right',
      voicePitch: 'surni',
      text: 'ASEP, JANGAN!!'
    }
  ];
}

export function getEndingBSurniDeathLines(flags: StoryFlags): DialogueLine[] {
  return [
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_terluka',
      side: 'left',
      voicePitch: 'asep',
      text: 'Surni... kenapa kamu lari ke depan?! Lihat aku, tolong jangan pejamkan mata...!'
    },
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_menangis',
      side: 'right',
      voicePitch: 'surni',
      text: flags.confessedInGarden
        ? 'Bodoh... aku cuma nggak mau kamu jadi pembunuh... gara-gara aku. Sekarang... tanganku dingin banget, Sep...'
        : 'Nggak sakit... kok. Cuma capek... makasih ya, Sep... sudah sempat datang...'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_terluka',
      side: 'left',
      voicePitch: 'asep',
      text: 'Surni?! Surni, dengar aku... jangan tinggalin aku sendirian di sini...'
    }
  ];
}

export function getEndingBPhase3WakeLines(): DialogueLine[] {
  return [
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_kalap',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Lucu sekali. Kau sendiri yang menghabisinya, lalu sekarang menangis di lantai? Bangun, pengawal. Urusan kita belum selesai!'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_terluka',
      side: 'left',
      voicePitch: 'asep',
      text: '...Diam kau. Malam ini tidak ada satu pun dari kita yang keluar dari ruangan ini hidup-hidup.'
    }
  ];
}

export function getEndingCExposeLines(): DialogueLine[] {
  return [
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_tegas',
      side: 'left',
      voicePitch: 'asep',
      text: 'Aku nggak perlu membunuhmu, Raphael. Pengawal istana, tolong lihat salinan surat ini!'
    },
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_marah',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Kertas apa itu?! Jangan percaya omong kosong pengawal rendahan! Tangkap dia sekarang!'
    },
    {
      speaker: 'Penjaga Gerbang',
      roleTitle: 'Prajurit Keraton',
      portrait: 'npc_penjaga',
      side: 'left',
      voicePitch: 'npc',
      text: 'Tunggu... nomor resi dan cap lilin di salinan ini persis dari meja kerja Panglima Raphael sendiri, bukan dari pihak bangsawan.'
    },
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_cemas',
      side: 'right',
      voicePitch: 'surni',
      text: 'Benar! Raphael mengancamku dengan surat itu supaya aku mau bertunangan malam ini. Ayahku difitnah!'
    },
    {
      speaker: 'Pengawal Elit',
      roleTitle: 'Pengawal Istana',
      portrait: 'npc_penjaga',
      side: 'left',
      voicePitch: 'npc',
      text: 'Kami sudah dengar keributan sampai koridor, dan bukti ini jelas. Maaf, Panglima — perintah penahanan darurat berlaku untuk Anda malam ini.'
    },
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_kalap',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Berani kalian menyentuhku?! Kalian tahu siapa yang pegang komando istana—'
    },
    {
      speaker: 'Penjaga Gerbang',
      roleTitle: 'Prajurit Keraton',
      portrait: 'npc_penjaga',
      side: 'left',
      voicePitch: 'npc',
      text: 'Dakwaan terhadap ayah Putri Surni gugur dan perjodohan malam ini dibatalkan. Bawa Raphael ke sel pengawasan!'
    }
  ];
}

export function getEndingCDawnLines(flags: StoryFlags): DialogueLine[] {
  return getEndingCDawnFormalLines(flags);
}

/** Pembuka fajar: keduanya masih menjaga jarak formal, ayah Surni baru pulang dengan selamat. */
export function getEndingCDawnFormalLines(flags: StoryFlags): DialogueLine[] {
  return [
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: 'Menjelang subuh, lentera pesta di Balairung satu per satu dipadamkan. Di Teras Fajar, langit timur mulai pecah oleh cahaya keemasan.'
    },
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_lembut',
      side: 'right',
      voicePitch: 'surni',
      text: 'Ayah baru saja dikawal pulang dengan selamat. Rasanya baru kali ini aku bisa bernapas lega melihat matahari terbit, Sep.'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_normal',
      side: 'left',
      voicePitch: 'asep',
      text: 'Syukurlah... sekarang Anda nggak perlu takut lagi. Tugas saya mengawal dari belakang sudah selesai.'
    },
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_lembut',
      side: 'right',
      voicePitch: 'surni',
      text: flags.confessedInGarden
        ? 'Jangan bilang begitu. Sejak pengakuanmu di Taman Senja, aku tahu kamu bukan cuma menjalankan tugas.'
        : 'Jangan bilang begitu. Tiga tahun kamu berdiri di balik bayangan itu bukan cuma soal tugas, kan?'
    }
  ];
}

/** Puncak "Hapus Jarak": Surni mendekat, genggaman tangan, lalu pelukan hangat di Teras Fajar. */
export function getEndingCDawnRomanceLines(flags: StoryFlags): DialogueLine[] {
  return [
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: 'Surni melangkah pelan memangkas jarak di antara mereka. Selendang pastelnya berkibar lembut diterpa angin subuh.'
    },
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_lembut',
      side: 'right',
      voicePitch: 'surni',
      text: 'Mulai pagi ini, kamu nggak usah berdiri di balik bayangan lagi. Tetaplah di sebelahku, Asep.'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_normal',
      side: 'left',
      voicePitch: 'asep',
      text: 'Aku... cuma pengawal biasa, Putri. Tanganku kasar, seragamku lusuh. Apa kamu nggak salah pilih?'
    },
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_menangis',
      side: 'right',
      voicePitch: 'surni',
      text: 'Justru tangan itu yang menahan surat palsu demi keluargaku. Justru langkah kakimu yang selalu kembali, bahkan saat kau sendiri terluka.'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_sedih',
      side: 'left',
      voicePitch: 'asep',
      text: flags.confessedInGarden
        ? 'Sejak di taman itu aku sudah bilang... aku mencintaimu, Surni. Bukan sebagai pengawal.'
        : 'Sejak dulu aku cuma berani menjaga dari jauh. Tapi pagi ini... aku nggak mau lagi berpura-pura.'
    },
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: 'Surni meraih tangannya, lalu bersandar memeluk dada Asep tepat saat matahari terbit penuh menyinari lembah.'
    }
  ];
}

/** Pelukan puncak di bawah sinar fajar. */
export function getEndingCEmbraceLines(flags: StoryFlags): DialogueLine[] {
  return [
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_lembut',
      side: 'right',
      voicePitch: 'surni',
      text: 'Akhirnya... aku bisa memelukmu tanpa takut ada yang memisahkan.'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_normal',
      side: 'left',
      voicePitch: 'asep',
      text: flags.confessedInGarden
        ? 'Aku akan menjaga pagi-pagi seperti ini, bukan dari balik pintu lagi. Tapi langsung di sampingmu.'
        : 'Aku nggak tahu apa yang akan terjadi besok. Tapi selama kamu mau, aku akan tetap di sini.'
    },
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: 'Kelopak kamboja beterbangan bersama hangatnya sinar fajar, menyambut pagi pertama yang tak lagi mereka jalani sendirian.'
    }
  ];
}

/** Ciuman pertama di Teras Fajar — sprite loop kiss setelah pelukan. */
export function getEndingCKissLines(flags: StoryFlags): DialogueLine[] {
  return [
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: 'Setelah pelukan itu meluruh, Asep mengangkat tangan — menangkup pipi Surni dengan hati-hati, seolah benda paling rapuh yang pernah ia jaga.'
    },
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_lembut',
      side: 'right',
      voicePitch: 'surni',
      text: 'Kenapa tanganmu gemetar, Asep? ...Cukup begini saja memelukku. Aku nggak minta lebih.'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_normal',
      side: 'left',
      voicePitch: 'asep',
      text: flags.confessedInGarden
        ? 'Aku gemetar karena akhirnya benar. Dan hari ini aku mau satu janji lagi — bukan sebagai pengawal, tapi sebagai milikmu.'
        : 'Aku gemetar karena terlalu lama menahan diri. Dan hari ini aku mau satu janji lagi — bukan sebagai pengawal, tapi sebagai milikmu.'
    },
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: 'Surni memejamkan mata dan menengadahkan wajahnya. Angin subuh menahan napas — lalu ciuman pertama mekar di bawah langit keemasan.'
    }
  ];
}

/** Baris penutup saat CG ciuman pertama reveal penuh. */
export function getEndingCKissCgLines(flags: StoryFlags): DialogueLine[] {
  return [
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_menangis',
      side: 'right',
      voicePitch: 'surni',
      text: 'Airmata bahagianya meluncur pipi. Sebelum fajar terakhir dalam hidupku... tetaplah di sini, di sisiku, Asep.'
    },
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: flags.confessedInGarden
        ? 'Matahari yang terbit mengunci mereka dalam cahaya emas. Mulai hari itu, tak ada lagi bayangan yang berani memisahkan.'
        : 'Matahari yang terbit mengunci mereka dalam cahaya emas. Sisa malam-malam yang panjang tak lagi pernah menakuti mereka berdua.'
    }
  ];
}

/** Momen kelegaan serius di Balairung sebelum fajar — tanpa pelukan romantis dulu. */
export function getEndingCReliefLines(flags: StoryFlags): DialogueLine[] {
  return [
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: 'Pintu Balairung menutup di belakang langkah para pengawal yang menggiring Raphael. Untuk pertama kalinya malam itu, aula besar itu terasa sunyi.'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_sedih',
      side: 'left',
      voicePitch: 'asep',
      text: 'Dia sudah dibawa ke sel pengawasan. Badai malam ini benar-benar sudah lewat...'
    },
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_sedih',
      side: 'right',
      voicePitch: 'surni',
      text: 'Ayah aman, dan dakwaan itu gugur. Aku... aku bahkan belum sempat percaya semua ini benar-benar selesai.'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_normal',
      side: 'left',
      voicePitch: 'asep',
      text: flags.confessedInGarden
        ? 'Istirahatlah sebentar, Putri. Aku akan tetap berjaga di sini sampai pagi benar-benar datang.'
        : 'Istirahatlah sebentar, Putri. Setidaknya malam ini, nggak ada lagi yang berani mengancam keluargamu.'
    },
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: 'Mereka berdiri berjarak sopan di tengah aula yang kini lengang, membiarkan napas panjang pertama malam itu keluar perlahan. Di luar, langit mulai memerah.'
    }
  ];
}

/** Cooldown "Salah Tingkah & Ketawa Lega" tepat setelah joget Cat Scuba Dance di Balairung. */
export function getEndingCScubaCooldownLines(): DialogueLine[] {
  return [
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_lembut',
      side: 'right',
      voicePitch: 'surni',
      text: '...Tunggu. Kita barusan ngapain sih di tengah Balairung?'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_normal',
      side: 'left',
      voicePitch: 'asep',
      text: 'Nggak tahu juga, Putri... rasanya kalau nggak gitu, tegang malam ini nggak bakal turun-turun.'
    },
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_lembut',
      side: 'right',
      voicePitch: 'surni',
      text: 'Haha... dasar. Yuk keluar ke teras sebentar, langit timur kayaknya sudah mulai terang.'
    }
  ];
}

/** Dialog geraman kejatuhan terakhir Raphael di bawah belenggu (hening dramatis). */
export function getEndingCArrestLines(): DialogueLine[] {
  return [
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: 'Denting belenggu besi menggema di Balairung yang mendadak hening. Silangan tombak menahan setiap gerak Panglima yang selama ini tak tersentuh.'
    },
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_kalap',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Lepaskan! Kalian tahu siapa yang selama ini menjaga perbatasan ini?! Tanpa aku, istana ini cuma—'
    },
    {
      speaker: 'Pengawal Elit',
      roleTitle: 'Pengawal Istana',
      portrait: 'npc_penjaga',
      side: 'left',
      voicePitch: 'npc',
      text: 'Diam. Surat dakwaan palsu itu lebih jujur daripada seluruh sumpahmu, Panglima.'
    },
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_marah',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Asep... pengawal rendahan... kau pikir menang malam ini membuatmu pantas berdiri di sampingnya?'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_tegas',
      side: 'left',
      voicePitch: 'asep',
      text: 'Aku nggak butuh pantas di matamu, Raphael. Aku cuma nggak mau ada lagi orang yang dipaksa diam di bawah ancamanmu.'
    },
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: 'Raphael terseret berdiri, kedua tangannya terikat rantai. Untuk pertama kalinya, wajah angkuhnya runtuh menjadi amarah yang tak berdaya.'
    }
  ];
}

export interface CreatorCrawlBlock {
  lines: readonly string[];
  isSignature?: boolean;
}

export const ENDING_A_CREATOR_CRAWL: readonly CreatorCrawlBlock[] = [
  {
    lines: [
      'Asep memilih mundur dari Balairung.',
      'Ia meletakkan golok dan seragamnya,',
      'agar keluarga Putri Surni tetap aman.'
    ]
  },
  {
    lines: [
      'Di dalam istana, Surni tak punya pilihan lain.',
      'Raphael mendapatkan semua yang ia mau,',
      'tapi ia tahu Surni tak pernah memilihnya.'
    ]
  },
  {
    lines: [
      'Beberapa bulan kemudian, lonceng pernikahan berbunyi.',
      'Dari bukit luar perbatasan, Asep mendengarnya sebentar,',
      'lalu berjalan pergi.'
    ]
  },
  {
    isSignature: true,
    lines: ['— Irvan Yunar', 'Petualangan Asep']
  }
];

export const ENDING_B_CREATOR_CRAWL: readonly CreatorCrawlBlock[] = [
  {
    lines: [
      'Di lantai Balairung, pertarungan berhenti.',
      'Tiga orang tumbang di ruangan yang sama,',
      'dan tak ada yang menang malam itu.'
    ]
  },
  {
    lines: [
      'Putri Surni cuma ingin tak ada lagi yang mati.',
      'Namun tubuhnya sendiri yang menahan tebasan terakhir.'
    ]
  },
  {
    lines: [
      'Asep melawan untuk melindungi orang yang ia jaga selama tiga tahun,',
      'tapi justru kehilangan semuanya di ujung pertarungan.'
    ]
  },
  {
    isSignature: true,
    lines: ['— Irvan Yunar', 'Petualangan Asep']
  }
];

export const ENDING_C_CREATOR_CRAWL: readonly CreatorCrawlBlock[] = [
  {
    lines: [
      'Malam panjang di Balairung selesai tanpa pertumpahan darah.',
      'Surat palsu yang ditemukan di koridor',
      'membuka kebohongan Raphael di depan para pengawal.'
    ]
  },
  {
    lines: [
      'Fitnah terhadap ayah Putri Surni dicabut.',
      'Perjodohan paksa itu batal malam itu juga.'
    ]
  },
  {
    lines: [
      'Pagi harinya di pelataran istana,',
      'Asep tak lagi sekadar mengawal dari belakang—',
      'mereka berdiri sejajar.'
    ]
  },
  {
    isSignature: true,
    lines: ['— Irvan Yunar', 'Petualangan Asep']
  }
];

export const ENDING_D_CREATOR_CRAWL: readonly CreatorCrawlBlock[] = [
  {
    lines: [
      'Suara lonceng pernikahan dari kejauhan',
      'membuat Asep nekat turun kembali ke istana.',
      'Ia menerobos Balairung dan menjatuhkan para pengawal.'
    ]
  },
  {
    lines: [
      'Asep sempat menjatuhkan Raphael dalam duel.',
      'Tapi saat perhatiannya teralih ke Surni,',
      'serangan dari belakang mengakhirinya.'
    ]
  },
  {
    lines: [
      'Di hadapan para tamu yang terdiam,',
      'tak ada yang bisa menolongnya.',
      'Lonceng pernikahan tetap berbunyi sampai akhir.'
    ]
  },
  {
    isSignature: true,
    lines: ['— Irvan Yunar', 'Petualangan Asep']
  }
];

export interface EpilogueInfo {
  badge: string;
  title: string;
  subtitle: string;
  summary: string;
}

export const EPILOGUE_DATA: Record<EndingId, EpilogueInfo> = {
  ending_a: {
    badge: 'Akhir 1 / 4',
    title: 'Pergi Tanpa Pamit',
    subtitle: 'Mengalah demi keselamatan keluarga Surni',
    summary:
      'Asep melepas golok dan pekerjaannya supaya ayah Surni tidak celaka. Ia meninggalkan istana sebelum acara selesai, sementara Surni tetap menjalani pernikahan itu.'
  },
  ending_b: {
    badge: 'Akhir 2 / 4',
    title: 'Malam Tanpa Pemenang',
    subtitle: 'Tak ada yang selamat dari Balairung',
    summary:
      'Surni tertikam saat mencoba menghentikan tebasan Asep. Raphael kembali menyerang dengan kalap, hingga di akhir duel Asep dan Raphael sama-sama tumbang.'
  },
  ending_c: {
    badge: 'Akhir 3 / 4 · True Ending',
    title: 'Fajar di Pelataran Istana',
    subtitle: 'Surat palsu terbongkar di depan para pengawal',
    summary:
      'Berbekal surat dari koridor dan kejujuran di Taman Senja, Asep membuktikan rekayasa Raphael. Fitnah ayah Surni gugur, pertunangan dibatalkan, dan mereka menyambut pagi bersama.'
  },
  ending_d: {
    badge: 'Akhir 4 / 4 · Bad Ending',
    title: 'Pernikahan Berdarah',
    subtitle: 'Serangan balik di tengah pesta pernikahan',
    summary:
      'Asep turun dari bukit dan menerobos Balairung saat mendengar lonceng pernikahan. Ia sempat menjatuhkan Raphael, tapi lengah ketika menoleh ke Surni dan tewas ditikam dari belakang.'
  }
};

export function getDefeatLines(): DialogueLine[] {
  return [
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: 'Golok Asep terpental ke lantai marmer. Lututnya menghantam karpet Balairung, tak sanggup bangkit lagi.'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_terluka',
      side: 'left',
      voicePitch: 'asep',
      text: 'Ugh... tanganku... sudah nggak kuat mengangkat golok lagi...'
    },
    {
      speaker: 'Putri Surni',
      roleTitle: 'Putri Bangsawan',
      portrait: 'surni_menangis',
      side: 'right',
      voicePitch: 'surni',
      text: 'Sudah! Tolong hentikan... Raphael, aku turuti semua maumu. Jangan sakiti dia lagi!'
    }
  ];
}

export function getPropDialogue(propId: string, flags: StoryFlags): DialogueLine[] {
  switch (propId) {
    case 'poster_pengumuman':
      return [
        {
          speaker: 'Narator',
          side: 'center',
          voicePitch: 'narrator',
          text: 'Di papan pengumuman alun-alun tertempel maklumat bertinta merah muda dan cap segel Panglima Raphael.',
          onEnter: () => {
            flags.inspectedPoster = true;
          }
        },
        {
          speaker: 'Asep',
          roleTitle: 'Pengawal Istana',
          portrait: 'asep_tegas',
          side: 'left',
          voicePitch: 'asep',
          text: '"Pengumuman Resmi: Malam ini digelar ikrar pertunangan Putri Surni dan Panglima Raphael. Dilarang mendekati sayap Balairung tanpa izin."'
        },
        {
          speaker: 'Asep',
          portrait: 'asep_sedih',
          side: 'left',
          voicePitch: 'asep',
          text: '(Cap pengesahannya bukan dari keluarga Putri Surni... semua diurus terburu-buru oleh pihak Raphael sendiri.)'
        }
      ];

    case 'kolam_teratai':
      return [
        {
          speaker: 'Narator',
          side: 'center',
          voicePitch: 'narrator',
          text: 'Permukaan kolam teratai memantulkan cahaya lentera senja. Beberapa kelopak bunga merah muda mengambang tenang di air.',
          onEnter: () => {
            flags.inspectedPond = true;
          }
        },
        {
          speaker: 'Asep',
          portrait: 'asep_sedih',
          side: 'left',
          voicePitch: 'asep',
          text: '(Dulu Putri Surni sering duduk di bangku batu dekat sini kalau lagi lelah dengar aturan istana. Malam ini rasanya tempat ini sepi sekali.)'
        }
      ];

    case 'surat_bersegel':
      return [
        {
          speaker: 'Narator',
          side: 'center',
          voicePitch: 'narrator',
          text: 'Di meja batu dekat tiang koridor tergeletak salinan surat dakwaan yang separuh tergulung, lengkap dengan cap lilin merah gelap.',
          onEnter: () => {
            flags.inspectedLetter = true;
          }
        },
        {
          speaker: 'Asep',
          portrait: 'asep_sedih',
          side: 'left',
          voicePitch: 'asep',
          text: '(Nomor resi dan tintanya persis keluar dari ruang kerja Raphael. Rumor pedagang di Alun-Alun tadi benar — ini surat jebakan.)'
        },
        {
          speaker: 'Asep',
          roleTitle: 'Pengawal Istana',
          portrait: 'asep_tegas',
          side: 'left',
          voicePitch: 'asep',
          text: '(Kubawa salinan surat ini. Kalau malam ini Raphael berkilah di depan para pengawal istana, kertas ini yang bakal bicara.)'
        }
      ];

    default:
      return [];
  }
}

export function getKoridorGuardIntroLines(flags: StoryFlags): DialogueLine[] {
  return [
    {
      speaker: 'Pengawal Elit',
      roleTitle: 'Pengawal Elit Raphael',
      portrait: 'npc_penjaga',
      side: 'right',
      voicePitch: 'npc',
      text: 'Berhenti di situ, Asep. Perintah Panglima Raphael jelas — pengawal luar tidak boleh melangkah ke Balairung malam ini.'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_tegas',
      side: 'left',
      voicePitch: 'asep',
      text: flags.inspectedLetter
        ? 'Minggir. Aku sudah lihat salinan surat palsu bertanda tangan Raphael di meja koridor. Aku harus menemui Surni sekarang!'
        : 'Minggir. Surat yang dipakai buat mengancam keluarga Putri Surni itu palsu. Aku nggak mau ribut sama kamu.'
    },
    {
      speaker: 'Pengawal Elit',
      roleTitle: 'Pengawal Elit Raphael',
      portrait: 'npc_penjaga',
      side: 'right',
      voicePitch: 'npc',
      text: 'Kalau memang berniat menantang Panglima di dalam, lewati tombakku dulu! Tunjukkan seberapa tajam golok pengawal rendahan!'
    }
  ];
}

export function getKoridorGuardVictoryLines(flags: StoryFlags): DialogueLine[] {
  return [
    {
      speaker: 'Pengawal Elit',
      roleTitle: 'Pengawal Elit Raphael',
      portrait: 'npc_penjaga',
      side: 'right',
      voicePitch: 'npc',
      text: 'Ugh... tangkisanmu barusan gila. Tombakku sampai terpental...'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_tegas',
      side: 'left',
      voicePitch: 'asep',
      text: 'Aku nggak berniat melukaimu. Tetap di sini — urusanku cuma sama Panglima Raphael di Balairung.',
      onEnter: () => {
        flags.passedKoridorGuard = true;
      }
    }
  ];
}
