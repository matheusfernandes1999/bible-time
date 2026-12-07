/* Reis e profetas do período do reino dividido (997–607 AEC).
   Anos em AEC; valores aproximados, seguindo a cronologia usada nas publicações das Testemunhas de Jeová.
   [id, nome, inicio, fim, referência, nota] */
export const FIM = 607;
export const INICIO = 997;
export const JUDA = [
  ['roboao', 'Roboão', 997, 980, '1 Reis 11:43; 14:21'],
  ['abias', 'Abias', 980, 977, '1 Reis 15:1, 2'],
  ['asa', 'Asa', 977, 937, '1 Reis 15:9, 10'],
  ['jeosafa', 'Jeosafá', 937, 913, '1 Reis 22:41, 42'],
  ['jeorao-juda', 'Jeorão', 913, 907, '2 Reis 8:16, 17'],
  ['acazias-juda', 'Acazias', 907, 906, '2 Reis 8:25, 26'],
  ['atalia', 'Atalia', 906, 899, '2 Reis 11:1–3'],
  ['joas-juda', 'Joás', 899, 859, '2 Reis 12:1'],
  ['amazias', 'Amazias', 859, 830, '2 Reis 14:1, 2'],
  ['uzias', 'Uzias', 829, 778, '2 Reis 15:1, 2'],
  ['jotao', 'Jotão', 778, 762, '2 Reis 15:32, 33'],
  ['acaz', 'Acaz', 762, 746, '2 Reis 16:1, 2'],
  ['ezequias', 'Ezequias', 746, 716, '2 Reis 18:1, 2'],
  ['manasses', 'Manassés', 716, 661, '2 Reis 21:1'],
  ['amom', 'Amom', 661, 659, '2 Reis 21:19'],
  ['josias', 'Josias', 659, 628, '2 Reis 22:1'],
  ['jeoacaz-juda', 'Jeoacaz', 628, 628, '2 Reis 23:31'],
  ['jeoaquim', 'Jeoaquim', 628, 618, '2 Reis 23:36'],
  ['joaquim', 'Joaquim', 618, 617, '2 Reis 24:8'],
  ['zedequias', 'Zedequias', 617, 607, '2 Reis 24:18'],
];
export const ISRAEL = [
  ['jeroboao-i', 'Jeroboão I', 997, 976, '1 Reis 12:20; 14:20'],
  ['nadabe', 'Nadabe', 976, 975, '1 Reis 15:25'],
  ['baasa', 'Baasa', 975, 952, '1 Reis 15:33'],
  ['ela', 'Elá', 952, 951, '1 Reis 16:8'],
  ['zimri', 'Zinri', 951, 951, '1 Reis 16:15'],
  ['onri', 'Onri', 951, 940, '1 Reis 16:23'],
  ['acabe', 'Acabe', 940, 920, '1 Reis 16:29'],
  ['acazias-israel', 'Acazias', 920, 919, '1 Reis 22:51'],
  ['jeorao-israel', 'Jeorão', 919, 908, '2 Reis 3:1'],
  ['jeu', 'Jeú', 908, 881, '2 Reis 10:36'],
  ['jeoacaz-israel', 'Jeoacaz', 881, 864, '2 Reis 13:1'],
  ['joas-israel', 'Joás', 864, 849, '2 Reis 13:10'],
  ['jeroboao-ii', 'Jeroboão II', 849, 808, '2 Reis 14:23'],
  ['zacarias', 'Zacarias', 792, 792, '2 Reis 15:8'],
  ['salum', 'Salum', 791, 791, '2 Reis 15:13'],
  ['menaem', 'Menaém', 791, 781, '2 Reis 15:17'],
  ['pecaias', 'Pecaías', 781, 779, '2 Reis 15:23'],
  ['peca', 'Peca', 779, 759, '2 Reis 15:27'],
  ['oseias', 'Oseias', 748, 740, '2 Reis 17:1'],
];
/* profetas: [id, nome, inicio, fim, reino ('j' ou 'i'), referência] — períodos aproximados */
export const PROFETAS = [
  ['p-elias', 'Elias', 940, 905, 'i', '1 Reis 17:1; 2 Reis 2:11'],
  ['p-eliseu', 'Eliseu', 905, 850, 'i', '1 Reis 19:19; 2 Reis 13:20'],
  ['p-jonas', 'Jonas', 844, 820, 'i', '2 Reis 14:25; Jonas 1:1'],
  ['p-amos', 'Amós', 810, 804, 'i', 'Amós 1:1'],
  ['p-oseias', 'Oseias', 804, 745, 'i', 'Oseias 1:1'],
  ['p-joel', 'Joel', 820, 800, 'j', 'Joel 1:1'],
  ['p-isaias', 'Isaías', 778, 732, 'j', 'Isaías 1:1'],
  ['p-miqueias', 'Miqueias', 777, 717, 'j', 'Miqueias 1:1'],
  ['p-sofonias', 'Sofonias', 648, 630, 'j', 'Sofonias 1:1'],
  ['p-jeremias', 'Jeremias', 647, 607, 'j', 'Jeremias 1:1, 2'],
  ['p-naum', 'Naum', 650, 632, 'j', 'Naum 1:1'],
  ['p-habacuque', 'Habacuque', 640, 620, 'j', 'Habacuque 1:1'],
];

/* Tempo dos juízes: duração de vida de algumas pessoas (anos AEC, aproximados — as pontas esmaecidas indicam isso).
   [id, rótulo, início, fim, referência] */
export const VIDAS = [
  ['v-sifra', 'Sifrá, Puá, Anrão, Joquebede e Miriã', 1640, 1480, 'Êxodo 1:15; 6:20; 15:20'],
  ['v-moises', 'Moisés', 1593, 1473, 'Deuteronômio 34:7'],
  ['v-calebe', 'Calebe', 1550, 1430, 'Josué 14:10, 11'],
  ['v-josue', 'Josué', 1553, 1443, 'Josué 24:29'],
  ['v-raabe', 'Raabe', 1500, 1400, 'Josué 2:1; 6:25'],
  ['v-juizes', 'Noemi, Rute, Débora, Baraque, Jael, Gideão, Sansão, Jefté e a filha dele', 1445, 1090, 'Juízes 4:4; 6:11; 11:30; 13:24; Rute 1:1'],
  ['v-samuel', 'Samuel', 1188, 1085, '1 Samuel 1:20; 25:1'],
];
export const JUIZES_DE = 1473, JUIZES_ATE = 1117;
