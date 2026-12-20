// Har bir "dunyo" (biome) uchun sozlamalar va hikoya matnlari.
// Yangi dunyo qo'shish uchun shu massivga yangi obyekt qo'shing.

export const BIOMES = [
  {
    name: "Gulzor vodiy",
    seed: 1.3, amp: 2.2,
    sky: "#bfe6ff", fog: "#dff3ff", sun: "#fff4d6", water: "#5bb8e8",
    ground: ["#e9dca2", "#86c96b", "#5fae5a"],
    tree: "round", foliage: ["#4fa34f", "#74c065"], trunk: "#8a5a3a",
    rock: "#9aa3a8", decor: "#a6dc7c",
    itemPlural: "sehrli gullarni", itemColor: "#ff6fae", itemCount: 5,
    ambient: "fireflies", ambientColor: "#fff3a0",
    npc: { name: "Bobo Sadriddin", color: "#e0a96d" },
    story: {
      0: [
        "Salom, sayyoh! Gulzor vodiyga xush kelibsan.",
        "Vodiyimiz gullari sehrini yo'qotib bormoqda. Beshta sehrli gul vodiy bo'ylab sochilib ketgan.",
        "Ularni top, keyin uchta eski chiroqni birga yoqamiz. Shoshilma, yo'l go'zal!",
      ],
      3: [
        "Ofarin! Vodiy yana gullay boshladi.",
        "Mana, Oltin sahroga yo'l ochildi. U yerda Zarifa xola seni kutadi.",
      ],
    },
    hint: {
      1: "Pushti nur taratayotgan gullarni qidir. Ular yaqin joyda porlab turadi.",
      2: "Chiroqlar yoniga bor, ular o'zi yonadi.",
      4: "Portal ochiq. Unga kirsang, yangi joyga yetasan.",
    },
  },
  {
    name: "Oltin sahro",
    seed: 4.1, amp: 3.4,
    sky: "#ffe2b8", fog: "#ffeccc", sun: "#fff0c8", water: "#3fc5c0",
    ground: ["#f0d08a", "#e6bb6a", "#cf9a52"],
    tree: "cactus", foliage: ["#5f9e5a", "#76b36b"], trunk: "#6b4a2a",
    rock: "#b98d5a", decor: "#c9a35c",
    itemPlural: "suv kristallarini", itemColor: "#5ff0ff", itemCount: 5,
    ambient: "dust", ambientColor: "#f5d9a0",
    npc: { name: "Zarifa xola", color: "#d9627a" },
    story: {
      0: [
        "Assalomu alaykum! Sahroga xush kelibsan, sayyoh.",
        "Vohamizning suv kristallari qumga ko'milib ketgan. Ularsiz quduq qurib qoladi.",
        "Beshta kristallni top, so'ng yo'l chiroqlarini yoq. Karvonlar yo'ldan adashmasin.",
      ],
      3: [
        "Quduq yana suvga to'ldi! Sendan minnatdormiz.",
        "Endi shimolga, Qorli tog'larga bor. Ermak chol seni kutmoqda.",
      ],
    },
    hint: {
      1: "Moviy nur taratayotgan kristallarni qidir. Ular qum barxanlari orasida.",
      2: "Chiroqlar yoniga bor, ular o'zi yonadi.",
      4: "Portal ochiq. Qorli tog'lar sari yo'l ol.",
    },
  },
  {
    name: "Qorli tog'lar",
    seed: 7.7, amp: 3.0,
    sky: "#d5e6f5", fog: "#e8f1f9", sun: "#e8f2ff", water: "#a8dcf0",
    ground: ["#cfe3ee", "#f4f9fc", "#ffffff"],
    tree: "pine", foliage: ["#2f6b5c", "#3d8270"], trunk: "#5a3d2b",
    rock: "#8b97a3", decor: "#e4eef5",
    itemPlural: "yulduz parchalarini", itemColor: "#ffe27a", itemCount: 5,
    ambient: "snow", ambientColor: "#ffffff",
    npc: { name: "Ermak chol", color: "#5a8fd6" },
    story: {
      0: [
        "Mana, kelding! Bu yerda sovuq, lekin osmon juda chiroyli.",
        "Kecha yulduz tushdi, parchalari tog' bo'ylab sochilib ketdi. Beshtasini topib ber.",
        "Keyin yo'l chiroqlarini yoqamiz, tun yo'lovchilari uchun.",
      ],
      3: [
        "Sen eng uzoq sayohatni yakunlading, do'stim.",
        "Lekin sayohat hech qachon tugamaydi. Portal seni yana vodiyga olib boradi, u yerda yangi gullar ochilgan bo'ladi.",
      ],
    },
    hint: {
      1: "Sariq yulduz parchalarini qidir. Ular qorda yarqirab turadi.",
      2: "Chiroqlar yoniga bor, ular o'zi yonadi.",
      4: "Portal ochiq. Yana boshidan sayohat boshlaymiz!",
    },
  },
];
