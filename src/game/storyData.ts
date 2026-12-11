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
      portrait: 'raphael_helm',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Baru saja hendak kuangkat gelas penghormatan... dan tikus pengasingan ini berani menerobos masuk ke pernikahanku?'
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
      portrait: 'raphael_helm',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Pengawal elit! Pengkhianat rendahan ini mengotori lantai pesta. Kepung dan tebas dia di tempat!'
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
      portrait: 'raphael_helm',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Berani sekali... pengawal rendahan menodai hari pernikahanku.'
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
      portrait: 'raphael_helm',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Kalau begitu, matilah di karpet pestaku sendiri.'
    },
    {
      speaker: 'Panglima Raphael',
      roleTitle: 'Panglima Istana',
      portrait: 'raphael_helm',
      side: 'right',
      voicePitch: 'raphael',
      text: 'Pesta ini sudah kau kotori... kalau begitu, tak perlu lagi aku menyembunyikan wajah di balik helm ini!'
    },
    {
      speaker: 'Asep',
      roleTitle: 'Pengawal Istana',
      portrait: 'asep_tegas',
      side: 'left',
      voicePitch: 'asep',
      text: 'Lepas helm itu kalau berani. Aku akan menghentikanmu—demi Surni!'
    }
  ];
}

export function getEndingDHumiliationLines(flags: StoryFlags): DialogueLine[] {
  return [
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: 'Bilah emas itu ditarik paksa dari punggung Asep hingga tubuhnya terbanting keras ke marmer altar. Sebelum ia sempat menarik napas, sepatu bot berpelat baja milik Raphael menghantam dan menekan kepalanya ke lantai yang ternoda merah.'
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
      text: 'Raphael menginjak kepala Asep makin dalam ke marmer dingin di hadapan seluruh isi Balairung. Para tamu bangsawan membeku dalam diam yang penuh ketakutan—tak seorang pun berani bersuara, bergerak, ataupun menolong.'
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
  const raphaelPortrait =
    reason === 'qte'
      ? 'raphael_helm'
      : flags?.raphaelUnmasked
        ? 'raphael_angkuh'
        : 'raphael_helm';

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

export function getEndingCDawnLines(): DialogueLine[] {
  return [
    {
      speaker: 'Narator',
      side: 'center',
      voicePitch: 'narrator',
      text: 'Menjelang subuh, lentera pesta di Balairung satu per satu dipadamkan. Di pelataran taman, langit timur mulai pecah oleh cahaya keemasan.'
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
      text: 'Jangan bilang begitu. Mulai pagi ini, kamu nggak usah berdiri di balik bayangan lagi. Tetaplah di sebelahku, Asep.'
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
      'Di balik pintu Balairung yang pelan-pelan menjauh,',
      'tak ada darah yang kembali tumpah —',
      'tapi ada sesuatu yang retak dan tak pernah utuh lagi.'
    ]
  },
  {
    lines: [
      'Asep memilih kalah demi menyelamatkan keluarga orang yang ia cintai.',
      'Ia meninggalkan goloknya, jabatannya,',
      'dan satu-satunya rumah yang pernah ia kenal.'
    ]
  },
  {
    lines: [
      'Di belakangnya, Putri Surni hanya bisa menangis',
      'dalam dekapan orang yang tak pernah ia pilih —',
      'menyaksikan punggung Asep lenyap ditelan malam.'
    ]
  },
  {
    lines: [
      'Raphael mungkin mendapatkan kembali istana dan mahkotanya,',
      'tapi di balik pelukan penuh luka itu,',
      'ia tahu ada satu hal yang tak pernah bisa ia menangkan.'
    ]
  },
  {
    lines: [
      'Beberapa bulan kemudian, lonceng pernikahan akhirnya berbunyi.',
      'Dari bukit berkabut di luar perbatasan, Asep mendengarnya dalam diam,',
      'lalu melangkah pergi tanpa pernah menoleh lagi.'
    ]
  },
  {
    lines: [
      'Jujur, sebagai orang yang menulis cerita ini,',
      'kadang akhir tanpa kematian justru terasa paling sunyi.',
      'Semua orang tetap hidup, tapi tak satu pun yang benar-benar bahagia.'
    ]
  },
  {
    lines: [
      'Mungkin memang ada cinta yang bentuk tertingginya bukan memiliki,',
      'melainkan merelakan dari kejauhan —',
      'dan menanggung sepinya sendirian.'
    ]
  },
  {
    isSignature: true,
    lines: ['— Irvan Yunar', 'Penulis & Kreator Petualangan Asep']
  }
];

export const ENDING_B_CREATOR_CRAWL: readonly CreatorCrawlBlock[] = [
  {
    lines: [
      'Di lantai marmer Balairung, suara besi berhenti.',
      'Tiga orang tergeletak di ruangan yang sama,',
      'tapi tidak ada satu pun yang benar-benar menang malam itu.'
    ]
  },
  {
    lines: [
      'Putri Surni cuma ingin tidak ada lagi darah yang tumpah atas namanya.',
      'Ironisnya, justru tubuhnya sendiri yang memutus tebasan itu.'
    ]
  },
  {
    lines: [
      'Raphael mengira kekuasaan dan surat palsu bisa membeli segalanya.',
      'Sampai akhir, ia bahkan tidak mau mengakui bahwa ia kalah.'
    ]
  },
  {
    lines: [
      'Dan Asep — pengawal rendahan yang tiga tahun menjaga dari belakang —',
      'akhirnya berani melangkah ke depan,',
      'hanya untuk kehilangan satu-satunya orang yang ingin ia lindungi.'
    ]
  },
  {
    lines: [
      'Jujur, sebagai orang yang menulis cerita ini,',
      'aku sempat ragu membiarkan mereka bertiga berakhir seperti ini.',
      'Rasanya kejam menaruh akhir seberat ini di atas bahu karakter sendiri.'
    ]
  },
  {
    lines: [
      'Tapi di luar tembok istana, malam tetap berjalan seperti biasa.',
      'Angin bukit masih dingin, lampu alun-alun masih menyala,',
      'dan langit tetap penuh bintang tanpa peduli siapa yang gugur di dalam.'
    ]
  },
  {
    lines: [
      'Mungkin memang itu harga dari pilihan yang sudah terlanjur diayunkan.',
      'Istirahatlah, Asep. Istirahatlah, Surni.'
    ]
  },
  {
    isSignature: true,
    lines: ['— Irvan Yunar', 'Penulis & Kreator Petualangan Asep']
  }
];

export const ENDING_C_CREATOR_CRAWL: readonly CreatorCrawlBlock[] = [
  {
    lines: [
      'Malam panjang di Balairung akhirnya berakhir',
      'bukan oleh tajamnya golok atau amarah yang meluap,',
      'melainkan oleh kejujuran dan keberanian menjaga kebenaran.'
    ]
  },
  {
    lines: [
      'Dari alun-alun yang hangat sampai koridor yang sunyi,',
      'Asep memperhatikan hal-hal kecil yang orang lain lewatkan —',
      'dan memilih jujur di saat hatinya paling ragu.'
    ]
  },
  {
    lines: [
      'Ketika bukti surat palsu terbuka di hadapan para pengawal,',
      'takhta dan seragam kebesaran tak lagi bisa menutupi kebohongan Raphael.'
    ]
  },
  {
    lines: [
      'Fitnah terhadap ayah Putri Surni pun gugur.',
      'Tak ada nyawa yang harus padam di lantai marmer,',
      'dan tak ada perpisahan sunyi di balik bukit berkabut.'
    ]
  },
  {
    lines: [
      'Di pelataran istana yang disinari fajar pertama,',
      'pengawal rendahan yang tiga tahun berjaga dari belakang',
      'akhirnya boleh melangkah sejajar di samping orang yang ia lindungi.'
    ]
  },
  {
    lines: [
      'Jujur, sebagai orang yang menulis cerita ini,',
      'lega rasanya bisa mengantar mereka berdua sampai di pagi yang tenang ini.',
      'Terima kasih sudah ikut berjalan dan mencari jalan terbaik untuk Asep & Surni.'
    ]
  },
  {
    isSignature: true,
    lines: ['— Irvan Yunar', 'Penulis & Kreator Petualangan Asep']
  }
];

export const ENDING_D_CREATOR_CRAWL: readonly CreatorCrawlBlock[] = [
  {
    lines: [
      'Di balik kabut bukit perbatasan, Asep pernah memilih merelakan —',
      'tetapi dentang lonceng pernikahan itu merobek ketenangannya,',
      'menyeretnya turun kembali menuju lubang api yang sama.'
    ]
  },
  {
    lines: [
      'Ia menerobos Balairung yang megah dengan satu tekad putus asa,',
      'menebas empat pengawal elit dan menjatuhkan sang panglima di hadapan altar.',
      'Sekejap saja, seolah-olah cinta sanggup mematahkan segalanya.'
    ]
  },
  {
    lines: [
      'Namun kebahagiaan yang direbut tanpa kehati-hatian berujung singkat.',
      'Ketika Asep berlari memeluk Surni, bilah pengkhianatan menembus punggungnya',
      'dan menjatuhkannya tepat di depan orang yang paling ingin ia selamatkan.'
    ]
  },
  {
    lines: [
      'Di bawah sepatu bot Raphael, di hadapan para bangsawan yang membisu ketakutan,',
      'tak ada keajaiban yang turun dari langit,',
      'hanya tangisan Surni dan tawa dingin sang pemenang yang kejam.'
    ]
  },
  {
    lines: [
      'Saat pandangan Asep perlahan padam ditelan gelap,',
      'lonceng pernikahan kembali berdentang di atas lantai yang berdarah —',
      'menandakan pesta tetap berjalan di atas puing hidupnya.'
    ]
  },
  {
    lines: [
      'Jujur, sebagai orang yang menulis cerita ini,',
      'Ending D adalah pengingat paling pahit tentang batas antara nekat dan berani.',
      'Ada kalanya menolak melepaskan justru menghancurkan segalanya lebih kejam lagi.'
    ]
  },
  {
    isSignature: true,
    lines: ['— Irvan Yunar', 'Penulis & Kreator Petualangan Asep']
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
    badge: 'AKHIR 1 / 4',
    title: 'Pergi Tanpa Pamit',
    subtitle: 'Mengalah agar keluarga Surni tetap selamat',
    summary:
      'Asep memilih menjatuhkan goloknya dan menerima pengasingan. Dari balik bukit berkabut, ia mendengar lonceng pernikahan istana dari kejauhan. Surni selamat bersama keluarganya, tapi keduanya tak pernah bertemu lagi.'
  },
  ending_b: {
    badge: 'AKHIR 2 / 4',
    title: 'Malam Tanpa Pemenang',
    subtitle: 'Tiga nyawa padam di lantai marmer Balairung',
    summary:
      'Surni gugur saat menahan tebasan Asep, memicu bangkitnya Raphael untuk pertarungan hidup-mati terakhir. Di ujung malam, Asep dan Raphael saling menebas hingga keduanya tumbang. Tak ada yang selamat dari Balairung malam itu.'
  },
  ending_c: {
    badge: 'AKHIR 3 / 4 · TRUE ENDING',
    title: 'Fajar di Pelataran Istana',
    subtitle: 'Kebenaran terungkap, tak lagi menjaga dari balik bayangan',
    summary:
      'Dengan bukti surat palsu dari Koridor dan kejujuran di Taman Senja, Asep membongkar rekayasa Panglima Raphael di hadapan para pengawal istana. Fitnah terhadap ayah Surni gugur, perjodohan paksa dibatalkan, dan keduanya menyambut fajar baru berdampingan.'
  },
  ending_d: {
    badge: 'AKHIR 4 / 4 · SAD ENDING',
    title: 'Pernikahan Berdarah',
    subtitle: 'Penghinaan terakhir di hadapan altar yang megah',
    summary:
      'Tak sanggup mendengar lonceng pernikahan dari bukit, Asep turun menyerbu Balairung dan menebas para pengawal elit. Ia berhasil menjatuhkan Raphael dalam duel, namun lengah saat berlari menuju Surni. Ditikam dari belakang lalu kepalanya diinjak di lantai marmer di hadapan para tamu yang membeku ketakutan, pandangan Asep perlahan padam bersama tangisan Surni, tawa Raphael, dan dentang lonceng pernikahan.'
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
