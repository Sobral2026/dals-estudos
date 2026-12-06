import { describe, expect, it, vi } from "vitest";
import {
  ACADEMICO_VAZIO,
  agoraLocal,
  addAulas,
  aulaJaComecou,
  addAvaliacao,
  addMateria,
  conexoes,
  dataValida,
  expandirSemanal,
  faltasPorMateria,
  hojeLocal,
  marcarPresenca,
  mediaMateria,
  normalizarTag,
  proximasAulas,
  removerAvaliacao,
  removerMateria,
} from "./academico";
import type { Academico, Aula } from "./types";

function aula(p: Partial<Aula> & { id: string }): Aula {
  return { materiaId: "m1", data: "2026-12-07", inicio: "08:00", fim: "09:00", conteudo: "", tags: [], ...p };
}

describe("dataValida", () => {
  it("valida datas", () => {
    expect(dataValida("2026-02-28")).toBe(true);
    expect(dataValida("2026-02-30")).toBe(false);
    expect(dataValida("2026-13-01")).toBe(false);
    expect(dataValida("abc")).toBe(false);
  });
});

describe("expandirSemanal", () => {
  const base = { materiaId: "m1", data: "2026-12-07", inicio: "08:00", fim: "10:00", conteudo: "x", tags: [] };
  const novoId = () => {
    let n = 0;
    return () => `id${++n}`;
  };
  it("gera uma aula por semana", () => {
    const r = expandirSemanal(base, "2026-12-21", novoId());
    expect(r.erro).toBeUndefined();
    expect(r.aulas.map((a) => a.data)).toEqual(["2026-12-07", "2026-12-14", "2026-12-21"]);
  });
  it("vira o ano", () => {
    const r = expandirSemanal({ ...base, data: "2026-12-28" }, "2027-01-04", novoId());
    expect(r.aulas.map((a) => a.data)).toEqual(["2026-12-28", "2027-01-04"]);
  });
  it("erros", () => {
    const a = expandirSemanal(base, "2026-12-01", novoId());
    expect(a.aulas).toEqual([]);
    expect(a.erro).toBeDefined();
    expect(expandirSemanal({ ...base, data: "2026-02-30" }, "2026-12-21", novoId()).erro).toBeDefined();
    expect(expandirSemanal(base, "2026-13-01", novoId()).erro).toBeDefined();
  });
  it("limite de 120 aulas", () => {
    // 120 aulas: base + 119 semanas
    const ok = expandirSemanal(base, "2029-03-19", novoId());
    expect(ok.aulas).toHaveLength(120);
    const r = expandirSemanal(base, "2029-03-26", novoId());
    expect(r.aulas).toEqual([]);
    expect(r.erro).toBeDefined();
  });
});

describe("faltasPorMateria", () => {
  function com(faltas: number, limite?: number, extra: Aula[] = []): Academico {
    return {
      materias: [{ id: "m1", nome: "A", limiteFaltas: limite }],
      aulas: [...Array.from({ length: faltas }, (_, i) => aula({ id: `f${i}`, presenca: "falta" })), ...extra],
      avaliacoes: [],
    };
  }
  it("atenção", () => {
    const r = faltasPorMateria(com(6, 8))[0];
    expect(r.nivel).toBe("atencao");
    expect(r.restantes).toBe(2);
    expect(r.faltas).toBe(6);
  });
  it("ok", () => expect(faltasPorMateria(com(5, 8))[0].nivel).toBe("ok"));
  it("estourou", () => {
    const r = faltasPorMateria(com(9, 8))[0];
    expect(r.nivel).toBe("estourou");
    expect(r.restantes).toBe(0);
  });
  it("sem limite", () => {
    const r = faltasPorMateria(com(3))[0];
    expect(r.nivel).toBe("sem-limite");
    expect(r.restantes).toBeUndefined();
    expect(faltasPorMateria(com(3, 0))[0].nivel).toBe("sem-limite");
  });
  it("só conta falta", () => {
    const r = faltasPorMateria(com(0, 8, [aula({ id: "a", presenca: "presente" }), aula({ id: "b" })]))[0];
    expect(r.faltas).toBe(0);
  });
});

describe("mediaMateria", () => {
  const base: Academico = {
    materias: [{ id: "m1", nome: "A" }],
    aulas: [],
    avaliacoes: [
      { id: "1", materiaId: "m1", nome: "P1", nota: 8, peso: 1 },
      { id: "2", materiaId: "m1", nome: "P2", nota: 6, peso: 2 },
    ],
  };
  it("ponderada", () => {
    const r = mediaMateria(base, "m1");
    expect(r.media).toBeCloseTo(20 / 3, 5);
    expect(r.pesoTotal).toBe(3);
    expect(r.atingiuMedia).toBeNull();
  });
  it("sem avaliações", () => {
    const r = mediaMateria(base, "outra");
    expect(r.media).toBeNull();
    expect(r.atingiuMedia).toBeNull();
  });
  it("soma de pesos 0 vira média null, não NaN", () => {
    const a: Academico = {
      materias: [{ id: "m1", nome: "A" }],
      aulas: [],
      avaliacoes: [{ id: "x", materiaId: "m1", nome: "P", nota: 8, peso: 0 }],
    };
    const r = mediaMateria(a, "m1");
    expect(r.media).toBeNull();
    expect(r.pesoTotal).toBe(0);
    expect(r.atingiuMedia).toBeNull();
  });
  it("média mínima", () => {
    const a = { ...base, materias: [{ id: "m1", nome: "A", mediaMinima: 7 }] };
    expect(mediaMateria(a, "m1").atingiuMedia).toBe(false);
  });
});

describe("addAvaliacao", () => {
  const a = addMateria(ACADEMICO_VAZIO, { id: "m1", nome: "A" });
  const av = (o: object) => ({ id: "x", materiaId: "m1", nome: "P", nota: 5, peso: 1, ...o });
  it("recusa inválidas", () => {
    for (const o of [{ nota: 10.5 }, { nota: -1 }, { peso: 0 }, { materiaId: "zzz" }]) {
      const r = addAvaliacao(a, av(o));
      expect(r.erro).toBeDefined();
      expect(r.academico).toBe(a);
    }
  });
  it("aceita limites", () => {
    expect(addAvaliacao(a, av({ nota: 0 })).erro).toBeUndefined();
    const r = addAvaliacao(a, av({ nota: 10 }));
    expect(r.erro).toBeUndefined();
    expect(r.academico.avaliacoes).toHaveLength(1);
  });
});

describe("reducers", () => {
  it("removerMateria", () => {
    let a = addMateria(addMateria(ACADEMICO_VAZIO, { id: "m1", nome: "A" }), { id: "m2", nome: "B" });
    a = addAulas(a, [aula({ id: "a1", materiaId: "m1" }), aula({ id: "a2", materiaId: "m2" })]);
    a = addAvaliacao(a, { id: "v1", materiaId: "m1", nome: "P", nota: 5, peso: 1 }).academico;
    a = addAvaliacao(a, { id: "v2", materiaId: "m2", nome: "P", nota: 5, peso: 1 }).academico;
    const r = removerMateria(a, "m1");
    expect(r.materias.map((m) => m.id)).toEqual(["m2"]);
    expect(r.aulas.map((x) => x.id)).toEqual(["a2"]);
    expect(r.avaliacoes.map((x) => x.id)).toEqual(["v2"]);
  });
  it("marcarPresenca", () => {
    const a = addAulas(ACADEMICO_VAZIO, [aula({ id: "a1" })]);
    const b = marcarPresenca(a, "a1", "falta");
    expect(b.aulas[0].presenca).toBe("falta");
    expect(marcarPresenca(b, "a1", undefined).aulas[0].presenca).toBeUndefined();
    expect(a.aulas[0].presenca).toBeUndefined();
  });
  it("removerAvaliacao", () => {
    const a = addAvaliacao(addMateria(ACADEMICO_VAZIO, { id: "m1", nome: "A" }), {
      id: "v1", materiaId: "m1", nome: "P", nota: 5, peso: 1,
    }).academico;
    expect(removerAvaliacao(a, "v1").avaliacoes).toEqual([]);
  });
});

describe("proximasAulas", () => {
  const a: Academico = {
    materias: [],
    avaliacoes: [],
    aulas: [
      aula({ id: "tarde", data: "2026-12-08", inicio: "14:00", fim: "15:00" }),
      aula({ id: "passada", data: "2026-12-07", inicio: "08:00", fim: "09:00" }),
      aula({ id: "agora", data: "2026-12-07", inicio: "09:30", fim: "11:00" }),
      aula({ id: "cedo", data: "2026-12-08", inicio: "07:00", fim: "08:00" }),
      aula({ id: "ontem", data: "2026-12-06" }),
    ],
  };
  it("filtra e ordena", () => {
    expect(proximasAulas(a, "2026-12-07", "10:00", 10).map((x) => x.id)).toEqual(["agora", "cedo", "tarde"]);
  });
  it("aula que termina exatamente agora ainda conta", () => {
    const b: Academico = {
      materias: [],
      avaliacoes: [],
      aulas: [aula({ id: "limite", inicio: "09:00", fim: "10:00" }), aula({ id: "ja-foi", inicio: "08:00", fim: "09:59" })],
    };
    expect(proximasAulas(b, "2026-12-07", "10:00", 10).map((x) => x.id)).toEqual(["limite"]);
  });
  it("respeita max", () => {
    expect(proximasAulas(a, "2026-12-07", "10:00", 2).map((x) => x.id)).toEqual(["agora", "cedo"]);
  });
});

describe("normalizarTag", () => {
  it("normaliza", () => expect(normalizarTag(" Coração ")).toBe("coracao"));
});

describe("conexoes", () => {
  const mats = [
    { id: "m1", nome: "Anatomia" },
    { id: "m2", nome: "Fisiologia" },
    { id: "m3", nome: "Histologia" },
  ];
  it("liga matérias distintas", () => {
    const a: Academico = {
      materias: mats,
      avaliacoes: [],
      aulas: [
        aula({ id: "a1", materiaId: "m1", tags: ["Coração"] }),
        aula({ id: "a2", materiaId: "m2", tags: ["coracao"] }),
        aula({ id: "a3", materiaId: "m1", tags: ["Rim"] }),
        aula({ id: "a4", materiaId: "m1", tags: ["rim"] }),
      ],
    };
    const r = conexoes(a);
    expect(r).toHaveLength(1);
    expect(r[0].tag).toBe("coracao");
    expect(r[0].materiaIds.sort()).toEqual(["m1", "m2"]);
    expect(r[0].aulaIds.sort()).toEqual(["a1", "a2"]);
  });
  it("ordena por nº de matérias", () => {
    const a: Academico = {
      materias: mats,
      avaliacoes: [],
      aulas: [
        aula({ id: "a1", materiaId: "m1", tags: ["a", "z"] }),
        aula({ id: "a2", materiaId: "m2", tags: ["a", "z"] }),
        aula({ id: "a3", materiaId: "m3", tags: ["z"] }),
      ],
    };
    expect(conexoes(a).map((c) => c.tag)).toEqual(["z", "a"]);
  });
  it("em empate de matérias, ordena em ordem alfabética", () => {
    const a: Academico = {
      materias: mats,
      avaliacoes: [],
      aulas: [
        aula({ id: "a1", materiaId: "m1", tags: ["b", "a"] }),
        aula({ id: "a2", materiaId: "m2", tags: ["b", "a"] }),
      ],
    };
    expect(conexoes(a).map((c) => c.tag)).toEqual(["a", "b"]);
  });
});

describe("aulaJaComecou", () => {
  it("dia anterior já começou; dia seguinte não", () => {
    expect(aulaJaComecou({ data: "2026-12-06", inicio: "23:00" }, "2026-12-07", "00:01")).toBe(true);
    expect(aulaJaComecou({ data: "2026-12-08", inicio: "00:00" }, "2026-12-07", "23:59")).toBe(false);
  });
  it("hoje: só depois do horário de início, inclusive às HH:MM exatas", () => {
    expect(aulaJaComecou({ data: "2026-12-07", inicio: "18:00" }, "2026-12-07", "08:00")).toBe(false);
    expect(aulaJaComecou({ data: "2026-12-07", inicio: "18:00" }, "2026-12-07", "18:00")).toBe(true);
    expect(aulaJaComecou({ data: "2026-12-07", inicio: "08:00" }, "2026-12-07", "18:00")).toBe(true);
  });
});

describe("agoraLocal", () => {
  it("usa a hora local com zero à esquerda", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2026, 11, 7, 7, 5));
      expect(agoraLocal()).toBe("07:05");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("hojeLocal", () => {
  it("usa a data local, não UTC", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2026, 11, 7, 23, 30));
      expect(hojeLocal()).toBe("2026-12-07");
    } finally {
      vi.useRealTimers();
    }
  });
});
