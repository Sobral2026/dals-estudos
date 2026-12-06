import type { Academico, Aula, Avaliacao, Materia } from "./types";

export const ACADEMICO_VAZIO: Academico = { materias: [], aulas: [], avaliacoes: [] };

const MAX_AULAS_POR_REPETICAO = 120;

function paraUtc(d: string): number {
  const [a, m, dia] = d.split("-").map(Number);
  return Date.UTC(a, m - 1, dia);
}

/** Data de hoje no relógio local (não UTC), formato YYYY-MM-DD. */
export function hojeLocal(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Hora atual no relógio local, formato HH:MM. */
export function agoraLocal(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** A aula já começou? Só então faz sentido marcar presença ou falta. */
export function aulaJaComecou(a: { data: string; inicio: string }, hoje: string, agoraHora: string): boolean {
  return a.data < hoje || (a.data === hoje && a.inicio <= agoraHora);
}

export function dataValida(d: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const ms = paraUtc(d);
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === d;
}

export function expandirSemanal(
  base: Omit<Aula, "id" | "presenca">,
  ate: string,
  novoId: () => string,
): { aulas: Aula[]; erro?: string } {
  if (!dataValida(base.data)) return { aulas: [], erro: "Data inicial inválida." };
  if (!dataValida(ate)) return { aulas: [], erro: "Data final inválida." };
  if (ate < base.data) return { aulas: [], erro: "A data final é anterior à inicial." };
  const fim = paraUtc(ate);
  const aulas: Aula[] = [];
  for (let ms = paraUtc(base.data); ms <= fim; ms += 7 * 86_400_000) {
    if (aulas.length >= MAX_AULAS_POR_REPETICAO) {
      return { aulas: [], erro: `A repetição passa de ${MAX_AULAS_POR_REPETICAO} aulas.` };
    }
    aulas.push({ ...base, tags: [...base.tags], id: novoId(), data: new Date(ms).toISOString().slice(0, 10) });
  }
  return { aulas };
}

export interface ResumoFaltas {
  materiaId: string;
  faltas: number;
  limite?: number;
  restantes?: number;
  nivel: "sem-limite" | "ok" | "atencao" | "estourou";
}

export function faltasPorMateria(a: Academico): ResumoFaltas[] {
  return a.materias.map((m) => {
    const faltas = a.aulas.filter((x) => x.materiaId === m.id && x.presenca === "falta").length;
    const limite = m.limiteFaltas;
    if (limite === undefined || limite <= 0) return { materiaId: m.id, faltas, nivel: "sem-limite" };
    const nivel = faltas > limite ? "estourou" : faltas >= 0.75 * limite ? "atencao" : "ok";
    return { materiaId: m.id, faltas, limite, restantes: Math.max(limite - faltas, 0), nivel };
  });
}

export function mediaMateria(
  a: Academico,
  materiaId: string,
): { media: number | null; pesoTotal: number; atingiuMedia: boolean | null } {
  const avs = a.avaliacoes.filter((v) => v.materiaId === materiaId);
  const pesoTotal = avs.reduce((s, v) => s + v.peso, 0);
  const media = avs.length && pesoTotal > 0 ? avs.reduce((s, v) => s + v.nota * v.peso, 0) / pesoTotal : null;
  const minima = a.materias.find((m) => m.id === materiaId)?.mediaMinima;
  const atingiuMedia = minima === undefined || media === null ? null : media >= minima;
  return { media, pesoTotal, atingiuMedia };
}

export function proximasAulas(a: Academico, hoje: string, agoraHora: string, max: number): Aula[] {
  return a.aulas
    .filter((x) => x.data > hoje || (x.data === hoje && x.fim >= agoraHora))
    .sort((x, y) => (x.data + x.inicio).localeCompare(y.data + y.inicio))
    .slice(0, max);
}

export function normalizarTag(t: string): string {
  return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
}

export function conexoes(a: Academico): { tag: string; materiaIds: string[]; aulaIds: string[] }[] {
  const mapa = new Map<string, { materiaIds: Set<string>; aulaIds: string[] }>();
  for (const aula of a.aulas) {
    for (const tag of new Set(aula.tags.map(normalizarTag).filter(Boolean))) {
      const e = mapa.get(tag) ?? { materiaIds: new Set<string>(), aulaIds: [] };
      e.materiaIds.add(aula.materiaId);
      e.aulaIds.push(aula.id);
      mapa.set(tag, e);
    }
  }
  return [...mapa.entries()]
    .filter(([, e]) => e.materiaIds.size >= 2)
    .map(([tag, e]) => ({ tag, materiaIds: [...e.materiaIds], aulaIds: e.aulaIds }))
    .sort((x, y) => y.materiaIds.length - x.materiaIds.length || x.tag.localeCompare(y.tag));
}

export function addMateria(a: Academico, m: Materia): Academico {
  return { ...a, materias: [...a.materias, m] };
}

export function removerMateria(a: Academico, id: string): Academico {
  return {
    materias: a.materias.filter((m) => m.id !== id),
    aulas: a.aulas.filter((x) => x.materiaId !== id),
    avaliacoes: a.avaliacoes.filter((v) => v.materiaId !== id),
  };
}

export function addAulas(a: Academico, aulas: Aula[]): Academico {
  return { ...a, aulas: [...a.aulas, ...aulas] };
}

export function marcarPresenca(a: Academico, aulaId: string, p: "presente" | "falta" | undefined): Academico {
  return { ...a, aulas: a.aulas.map((x) => (x.id === aulaId ? { ...x, presenca: p } : x)) };
}

export function addAvaliacao(a: Academico, av: Avaliacao): { academico: Academico; erro?: string } {
  if (!(av.nota >= 0 && av.nota <= 10)) return { academico: a, erro: "A nota deve estar entre 0 e 10." };
  if (!(av.peso > 0)) return { academico: a, erro: "O peso deve ser maior que zero." };
  if (!a.materias.some((m) => m.id === av.materiaId)) return { academico: a, erro: "Matéria inexistente." };
  return { academico: { ...a, avaliacoes: [...a.avaliacoes, av] } };
}

export function removerAvaliacao(a: Academico, id: string): Academico {
  return { ...a, avaliacoes: a.avaliacoes.filter((v) => v.id !== id) };
}
