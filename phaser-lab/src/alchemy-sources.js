/** Ciclo 12: distribuição experimental derivada da descrição e raridade da curadoria.
 * Mantém os IDs, propriedades e fontes anteriores. Matérias de criaturas ausentes
 * chegam por comércio especializado (não por plantas nem drops de espécie errada).
 */
export const ALCHEMY_NODES=Object.freeze({
  "murin": [
    [
      "ing-juniper-berries",
      "Bagas de Zimbro",
      "herb",
      2,
      2,
      "comum"
    ],
    [
      "ing-lavender",
      "Lavanda Selvagem",
      "herb",
      2,
      2,
      "comum"
    ],
    [
      "ing-grass-pod",
      "Vagem da Charneca",
      "herb",
      2,
      2,
      "comum"
    ],
    [
      "ing-blisterwort",
      "Fungo de Bolha",
      "mushroom",
      2,
      2,
      "comum"
    ],
    [
      "ing-scaly-pholiota",
      "Cogumelo Escamoso",
      "mushroom",
      2,
      2,
      "comum"
    ],
    [
      "ing-mora-tapinella",
      "Cogumelo de Raiz",
      "mushroom",
      2,
      2,
      "comum"
    ],
    [
      "ing-elves-ear",
      "Orelha-de-Elfo",
      "mushroom",
      2,
      2,
      "comum"
    ],
    [
      "ing-blue-butterfly-wing",
      "Asa de Borboleta Azul",
      "trace",
      2,
      2,
      "comum"
    ],
    [
      "ing-honeycomb",
      "Favo de Mel",
      "trace",
      2,
      2,
      "comum"
    ],
    [
      "ing-beehive-husk",
      "Casca de Colmeia",
      "trace",
      2,
      2,
      "comum"
    ],
    [
      "ing-pine-thrush-egg",
      "Ovo de Tordo",
      "trace",
      2,
      2,
      "comum"
    ],
    [
      "ing-bee",
      "Abelha",
      "trace",
      2,
      2,
      "comum"
    ],
    [
      "ing-torchbug-thorax",
      "Tórax de Vaga-lume",
      "trace",
      2,
      2,
      "comum"
    ]
  ],
  "costa-sul": [
    [
      "ing-abecean-longfin",
      "Peixe-Espada do Sangue",
      "fish",
      1,
      2,
      "incomum"
    ],
    [
      "ing-pearl",
      "Pérola",
      "trace",
      1,
      2,
      "incomum"
    ],
    [
      "ing-small-pearl",
      "Pérola Pequena",
      "trace",
      2,
      2,
      "comum"
    ]
  ],
  "caatinga": [
    [
      "ing-ash-creep-cluster",
      "Tufo Cinzento",
      "herb",
      1,
      2,
      "incomum"
    ],
    [
      "ing-ashen-grass-pod",
      "Vagem Cinzenta",
      "herb",
      2,
      2,
      "comum"
    ],
    [
      "ing-dragon-s-tongue",
      "Língua-de-Dragão",
      "herb",
      1,
      2,
      "incomum"
    ],
    [
      "ing-jazbay-grapes",
      "Uvas de Jasmim",
      "herb",
      1,
      2,
      "incomum"
    ],
    [
      "ing-skeever-tail",
      "Cauda de Rato",
      "trace",
      2,
      2,
      "comum"
    ]
  ],
  "thargrid": [
    [
      "ing-tundra-cotton",
      "Algodão da Tundra",
      "herb",
      2,
      2,
      "comum"
    ],
    [
      "ing-yellow-mountain-flower",
      "Flor Amarela da Montanha",
      "herb",
      1,
      2,
      "incomum"
    ],
    [
      "ing-purple-mountain-flower",
      "Flor Violeta",
      "herb",
      2,
      2,
      "comum"
    ],
    [
      "ing-hawk-s-egg",
      "Ovo de Falcão",
      "trace",
      1,
      2,
      "incomum"
    ],
    [
      "ing-salmon-roe",
      "Ovas de Salmão",
      "fish",
      1,
      2,
      "incomum"
    ]
  ],
  "ironwood": [
    [
      "ing-canis-root",
      "Raiz Canina",
      "herb",
      1,
      2,
      "incomum"
    ],
    [
      "ing-taproot",
      "Raiz Mestra",
      "herb",
      1,
      1,
      "raro"
    ],
    [
      "ing-trama-root",
      "Raiz de Trama",
      "herb",
      1,
      2,
      "incomum"
    ],
    [
      "ing-small-antlers",
      "Chifres de Cervo",
      "trace",
      2,
      2,
      "comum"
    ],
    [
      "ing-large-antlers",
      "Chifres de Alce",
      "trace",
      1,
      2,
      "incomum"
    ],
    [
      "ing-luna-moth-wing",
      "Asa de Mariposa Lunar",
      "trace",
      1,
      2,
      "incomum"
    ],
    [
      "ing-boar-tusk",
      "Presa de Javali",
      "trace",
      2,
      2,
      "comum"
    ]
  ],
  "garganta": [
    [
      "ing-namira-s-rot",
      "Fungo de Gualápoles",
      "mushroom",
      2,
      2,
      "comum"
    ],
    [
      "ing-glow-dust",
      "Poeira Luminosa",
      "crystal",
      1,
      2,
      "incomum"
    ],
    [
      "ing-powdered-mammoth-tusk",
      "Pó de Presa de Mamute",
      "trace",
      1,
      1,
      "raro"
    ]
  ],
  "drakport": [
    [
      "ing-creep-cluster",
      "Tufo Rastejante",
      "herb",
      2,
      2,
      "comum"
    ],
    [
      "ing-gleamblossom",
      "Flor Luminescente",
      "herb",
      1,
      2,
      "incomum"
    ],
    [
      "ing-cyrodilic-spadetail",
      "Peixe de Escamas Finas",
      "fish",
      2,
      2,
      "comum"
    ],
    [
      "ing-silverside-perch",
      "Perca Prateada",
      "fish",
      2,
      2,
      "comum"
    ],
    [
      "ing-slaughterfish-scales",
      "Escamas de Piranha",
      "fish",
      2,
      2,
      "comum"
    ],
    [
      "ing-slaughterfish-egg",
      "Ovas de Piranha",
      "fish",
      2,
      2,
      "comum"
    ],
    [
      "ing-nordic-barnacle",
      "Craca de Rio",
      "trace",
      2,
      2,
      "comum"
    ],
    [
      "ing-blue-dartwing",
      "Libélula Azul",
      "trace",
      2,
      2,
      "comum"
    ],
    [
      "ing-orange-dartwing",
      "Libélula Laranja",
      "trace",
      2,
      2,
      "comum"
    ]
  ],
  "eldroth": [
    [
      "ing-scathecraw",
      "Espinho-da-Morte",
      "herb",
      1,
      1,
      "raro"
    ],
    [
      "ing-bleeding-crown",
      "Coroa Sangrenta",
      "mushroom",
      1,
      2,
      "incomum"
    ],
    [
      "ing-fly-amanita",
      "Amanita Rubra",
      "mushroom",
      1,
      2,
      "incomum"
    ],
    [
      "ing-ancestor-moth-wing",
      "Asa de Mariposa Ancestral",
      "trace",
      1,
      1,
      "raro"
    ]
  ],
  "vandar": [
    [
      "ing-crimson-nirnroot",
      "Raiz Velada Rubra",
      "herb",
      1,
      1,
      "epico"
    ],
    [
      "ing-void-salts",
      "Sais do Vazio",
      "crystal",
      1,
      1,
      "raro"
    ]
  ],
  "boca-abismo": [
    [
      "ing-poison-bloom",
      "Flor Venenosa",
      "herb",
      1,
      2,
      "incomum"
    ],
    [
      "ing-fire-salts",
      "Sais Ígneos",
      "crystal",
      1,
      1,
      "raro"
    ]
  ]
});
export const ALCHEMY_STOCK=Object.freeze({
  "portomonte": {
    "provisoes": [
      "ing-chicken-s-egg",
      "ing-wheat",
      "ing-garlic"
    ],
    "alquimia": [
      "ing-moon-sugar"
    ]
  },
  "thargrid": {
    "oculto": [
      "ing-falmer-ear",
      "ing-hawk-beak",
      "ing-giant-s-toe"
    ]
  },
  "ironwood": {
    "alquimia": [
      "ing-spriggan-sap",
      "ing-burnt-spriggan-wood"
    ]
  },
  "garganta": {
    "oculto": [
      "ing-chaurus-eggs",
      "ing-chaurus-hunter-antennae",
      "ing-troll-fat",
      "ing-berit-s-ashes"
    ]
  },
  "alem-sul": {
    "alquimia": [
      "ing-hagraven-feathers",
      "ing-hagraven-claw"
    ]
  },
  "eldroth": {
    "oculto": [
      "ing-human-flesh",
      "ing-human-heart"
    ]
  },
  "boca-abismo": {
    "oculto": [
      "ing-daedra-heart",
      "ing-spawn-ash"
    ]
  }
});
export const ALCHEMY_LOOT=Object.freeze({
  "mob-pantera-deslocadora": [
    "ing-eye-of-sabre-cat"
  ],
  "mob-espectro": [
    "ing-wisp-wrappings"
  ],
  "mob-espeto-infectado": [
    "ing-briar-heart"
  ]
});
const stocked=new Set(Object.values(ALCHEMY_STOCK).flatMap(p=>Object.values(p).flat()));
export function alchemyStockLimit(item){
 if(!stocked.has(item?.id))return null;
 return ({comum:8,incomum:4,raro:2,epico:1})[item.raridade]||1;
}
export function alchemyLoot(monsterId,baseDrop){
 const result={[baseDrop]:1};
 for(const id of ALCHEMY_LOOT[monsterId]||[])result[id]=(result[id]||0)+1;
 return result;
}
