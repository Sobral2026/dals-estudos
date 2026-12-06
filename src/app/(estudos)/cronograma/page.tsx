"use client";

import Link from "next/link";
import { useState } from "react";
import { Botao, Cartao, SeloStatus, TituloPagina } from "@/components/ui";
import { agoraLocal, aulaJaComecou, expandirSemanal, hojeLocal, normalizarTag } from "@/lib/academico";
import { cadastrarAulas, definirPresenca, useAcademico } from "@/lib/store";

const campo = "mt-1 min-h-11 w-full rounded-lg border border-neutral-300 px-3 py-2.5 font-normal outline-none focus:border-dals-600";

const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];

const fmtData = (d: string) => d.split("-").reverse().join("/");

/** Soma dias a uma data YYYY-MM-DD, sem depender de fuso. */
function somarDias(d: string, n: number): string {
  const [a, m, dia] = d.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, dia + n)).toISOString().slice(0, 10);
}

function diaDaSemana(d: string): number {
  const [a, m, dia] = d.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, dia)).getUTCDay();
}

/** Segunda-feira da semana que contém a data. */
function segundaDe(d: string): string {
  return somarDias(d, -((diaDaSemana(d) + 6) % 7));
}

export default function PaginaCronograma() {
  const academico = useAcademico();
  const hoje = hojeLocal();
  const agora = agoraLocal();
  const [inicioSemana, setInicioSemana] = useState(() => segundaDe(hojeLocal()));

  const [materiaId, setMateriaId] = useState("");
  const [data, setData] = useState("");
  const [inicio, setInicio] = useState("");
  const [fim, setFim] = useState("");
  const [conteudo, setConteudo] = useState("");
  const [tags, setTags] = useState("");
  const [repetir, setRepetir] = useState(false);
  const [ate, setAte] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const fimSemana = somarDias(inicioSemana, 6);
  const aulas = academico.aulas
    .filter((a) => a.data >= inicioSemana && a.data <= fimSemana)
    .sort((a, b) => (a.data + a.inicio).localeCompare(b.data + b.inicio));
  const dias = Array.from(new Set(aulas.map((a) => a.data)));
  const nomeMateria = (id: string) => academico.materias.find((m) => m.id === id)?.nome ?? "Matéria excluída";

  function cadastrar(e: React.FormEvent) {
    e.preventDefault();
    setAviso(null);
    if (!materiaId) return setErro("Escolha a matéria.");
    if (!data) return setErro("Informe a data.");
    if (!inicio || !fim) return setErro("Informe o horário de início e de fim.");
    if (fim <= inicio) return setErro("O horário de fim deve ser depois do início.");
    if (repetir && !ate) return setErro("Informe até quando repetir.");
    const r = expandirSemanal(
      {
        materiaId,
        data,
        inicio,
        fim,
        conteudo: conteudo.trim(),
        // Sem repetidas ("Coração, coracao" é um tema só): mantém a primeira grafia.
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter((t, i, todas) => t !== "" && todas.findIndex((o) => normalizarTag(o) === normalizarTag(t)) === i),
      },
      repetir ? ate : data,
      () => crypto.randomUUID(),
    );
    if (r.erro) return setErro(r.erro);
    cadastrarAulas(r.aulas);
    setErro(null);
    setAviso(r.aulas.length === 1 ? "1 aula cadastrada." : `${r.aulas.length} aulas cadastradas.`);
    setInicioSemana(segundaDe(data));
    setData("");
    setInicio("");
    setFim("");
    setConteudo("");
    setTags("");
    setRepetir(false);
    setAte("");
  }

  const botaoPresenca = "min-h-11 min-w-11 px-3";

  return (
    <div>
      <TituloPagina titulo="Cronograma" subtitulo="Suas aulas da semana e a presença em cada uma." />
      <p className="mb-6 rounded-lg bg-dals-50 p-3 text-sm text-dals-800">Importação do PDF da faculdade chega numa próxima etapa.</p>

      <Cartao className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Botao variante="secundario" className="min-h-11" onClick={() => setInicioSemana(somarDias(inicioSemana, -7))}>
            ← Anterior
          </Botao>
          <h2 className="text-center font-display text-lg font-semibold text-dals-800" aria-live="polite">
            {fmtData(inicioSemana)} a {fmtData(fimSemana)}
          </h2>
          <Botao variante="secundario" className="min-h-11" onClick={() => setInicioSemana(somarDias(inicioSemana, 7))}>
            Próxima →
          </Botao>
        </div>
        {inicioSemana !== segundaDe(hoje) && (
          <div className="mt-2 text-center">
            <Botao variante="fantasma" className="min-h-11" onClick={() => setInicioSemana(segundaDe(hoje))}>
              Voltar para esta semana
            </Botao>
          </div>
        )}

        {dias.length === 0 ? (
          <p className="mt-4 text-sm text-neutral-600">Nenhuma aula nesta semana.</p>
        ) : (
          <div className="mt-4 space-y-5">
            {dias.map((dia) => (
              <section key={dia} aria-labelledby={`dia-${dia}`}>
                <h3 id={`dia-${dia}`} className="text-sm font-bold uppercase tracking-wider text-neutral-500">
                  {DIAS[diaDaSemana(dia)]}, {fmtData(dia).slice(0, 5)}
                  {dia === hoje && <span className="ml-2 normal-case tracking-normal"><SeloStatus texto="Hoje" tom="info" /></span>}
                </h3>
                <ul className="mt-1 divide-y divide-neutral-200">
                  {aulas
                    .filter((a) => a.data === dia)
                    .map((a) => (
                      <li key={a.id} className="py-3">
                        <div className="text-sm font-semibold">
                          {a.inicio}–{a.fim} · {nomeMateria(a.materiaId)}
                          {a.presenca && (
                            <span className="ml-2">
                              <SeloStatus texto={a.presenca === "falta" ? "Falta" : "Presente"} tom={a.presenca === "falta" ? "erro" : "ok"} />
                            </span>
                          )}
                        </div>
                        {a.conteudo && <p className="mt-1 text-sm text-neutral-700">{a.conteudo}</p>}
                        {a.tags.length > 0 && (
                          <ul className="mt-1 flex flex-wrap gap-1">
                            {a.tags.map((t) => (
                              <li key={t} className="rounded-full bg-dals-100 px-2 py-0.5 text-xs text-dals-800">
                                {t}
                              </li>
                            ))}
                          </ul>
                        )}
                        {aulaJaComecou(a, hoje, agora) && (
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Botao variante={a.presenca === "presente" ? "primario" : "secundario"} className={botaoPresenca} aria-pressed={a.presenca === "presente"} aria-label={`Presente na aula de ${a.data.slice(8, 10)}/${a.data.slice(5, 7)} às ${a.inicio}`} onClick={() => definirPresenca(a.id, "presente")}>
                              Presente
                            </Botao>
                            <Botao variante={a.presenca === "falta" ? "primario" : "secundario"} className={botaoPresenca} aria-pressed={a.presenca === "falta"} aria-label={`Falta na aula de ${a.data.slice(8, 10)}/${a.data.slice(5, 7)} às ${a.inicio}`} onClick={() => definirPresenca(a.id, "falta")}>
                              Falta
                            </Botao>
                            <Botao variante="fantasma" className={botaoPresenca} aria-label={`Limpar presença da aula de ${a.data.slice(8, 10)}/${a.data.slice(5, 7)} às ${a.inicio}`} onClick={() => definirPresenca(a.id, undefined)}>
                              Limpar
                            </Botao>
                          </div>
                        )}
                      </li>
                    ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Cartao>

      <Cartao>
        <h2 className="font-display text-xl font-semibold text-dals-800">Nova aula</h2>
        {academico.materias.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-700">
            Cadastre uma matéria antes de adicionar aulas.{" "}
            <Link href="/materias" className="inline-flex min-h-11 items-center font-semibold text-dals-700 underline">
              Ir para Matérias
            </Link>
          </p>
        ) : (
          <form onSubmit={cadastrar} className="mt-4 space-y-4">
            <label className="block text-sm font-semibold">
              Matéria *
              <select value={materiaId} onChange={(e) => setMateriaId(e.target.value)} className={campo}>
                <option value="">Escolha…</option>
                {academico.materias.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold">
              Data *
              <input type="date" value={data} onChange={(e) => setData(e.target.value)} className={campo} />
            </label>
            <div className="grid grid-cols-2 gap-4">
              <label className="block text-sm font-semibold">
                Início *
                <input type="time" value={inicio} onChange={(e) => setInicio(e.target.value)} className={campo} />
              </label>
              <label className="block text-sm font-semibold">
                Fim *
                <input type="time" value={fim} onChange={(e) => setFim(e.target.value)} className={campo} />
              </label>
            </div>
            <label className="block text-sm font-semibold">
              Conteúdo
              <input value={conteudo} onChange={(e) => setConteudo(e.target.value)} maxLength={200} className={campo} />
            </label>
            <label className="block text-sm font-semibold">
              Tags (separadas por vírgula)
              <input value={tags} onChange={(e) => setTags(e.target.value)} className={campo} />
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={repetir} onChange={(e) => setRepetir(e.target.checked)} className="size-5" />
              Repetir toda semana até
            </label>
            {repetir && (
              <label className="block text-sm font-semibold">
                Data final *
                <input type="date" value={ate} onChange={(e) => setAte(e.target.value)} className={campo} />
              </label>
            )}
            {erro && (
              <p role="alert" className="rounded-lg bg-erro-suave p-2 text-sm text-erro">
                {erro}
              </p>
            )}
            {aviso && (
              <p role="status" className="text-sm font-semibold text-dals-800">
                {aviso}
              </p>
            )}
            <Botao type="submit" className="min-h-11">
              Adicionar aula
            </Botao>
          </form>
        )}
      </Cartao>
    </div>
  );
}
