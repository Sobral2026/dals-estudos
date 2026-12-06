"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { BarraProgresso, Botao, Cartao, SeloStatus, TituloPagina } from "@/components/ui";
import { agoraLocal, aulaJaComecou, faltasPorMateria, hojeLocal, mediaMateria } from "@/lib/academico";
import { definirPresenca, excluirAvaliacao, excluirMateria, lancarAvaliacao, useAcademico } from "@/lib/store";

const campo = "mt-1 min-h-11 w-full rounded-lg border border-neutral-300 px-3 py-2.5 font-normal outline-none focus:border-dals-600";

const COR_NIVEL = { "sem-limite": "bg-neutral-400", ok: "bg-ok", atencao: "bg-alerta", estourou: "bg-erro" } as const;
const TOM_NIVEL = { "sem-limite": "neutro", ok: "ok", atencao: "alerta", estourou: "erro" } as const;
const ROTULO_NIVEL = { "sem-limite": "Sem limite", ok: "Dentro do limite", atencao: "Atenção", estourou: "Limite excedido" } as const;

const fmt = (n: number) => n.toFixed(1).replace(".", ",");
const fmtData = (d: string) => d.split("-").reverse().join("/");

export default function PaginaMateria() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const academico = useAcademico();
  const [nome, setNome] = useState("");
  const [nota, setNota] = useState("");
  const [peso, setPeso] = useState("1");
  const [erro, setErro] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);

  const materia = academico.materias.find((m) => m.id === id);
  if (!materia) {
    return (
      <div>
        <TituloPagina titulo="Matéria não encontrada" />
        <Link href="/materias" className="inline-flex min-h-11 items-center font-semibold text-dals-700 underline">
          Voltar para Matérias
        </Link>
      </div>
    );
  }

  const resumo = faltasPorMateria(academico).find((r) => r.materiaId === materia.id);
  const { media, atingiuMedia } = mediaMateria(academico, materia.id);
  const hoje = hojeLocal();
  const agora = agoraLocal();
  const aulas = academico.aulas
    .filter((a) => a.materiaId === materia.id)
    .sort((a, b) => (a.data + a.inicio).localeCompare(b.data + b.inicio));
  const avaliacoes = academico.avaliacoes.filter((v) => v.materiaId === materia.id);

  function lancar(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return setErro("Informe o nome da avaliação.");
    const n = Number(nota.trim().replace(",", "."));
    const p = Number(peso.trim().replace(",", "."));
    if (!nota.trim() || Number.isNaN(n)) return setErro("Informe a nota.");
    if (!peso.trim() || Number.isNaN(p)) return setErro("Informe o peso.");
    const r = lancarAvaliacao({ materiaId: materia!.id, nome: nome.trim(), nota: n, peso: p });
    if (r) return setErro(r);
    setErro(null);
    setNome("");
    setNota("");
    setPeso("1");
  }

  function excluir() {
    const id = materia!.id;
    router.push("/materias");
    excluirMateria(id);
  }

  const botaoPresenca = "min-h-11 min-w-11 px-3";

  return (
    <div>
      <Link href="/materias" className="mb-2 inline-flex min-h-11 items-center text-sm font-semibold text-dals-700 underline">
        ← Matérias
      </Link>
      <TituloPagina titulo={materia.nome} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <Cartao>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-500">Faltas</h2>
            {resumo && <SeloStatus texto={ROTULO_NIVEL[resumo.nivel]} tom={TOM_NIVEL[resumo.nivel]} />}
          </div>
          <p className="mt-1 font-display text-3xl font-semibold text-dals-800">
            {resumo?.limite !== undefined ? `${resumo.faltas} de ${resumo.limite}` : (resumo?.faltas ?? 0)}
          </p>
          {resumo?.limite !== undefined ? (
            <div className="mt-2" role="img" aria-label={`${resumo.faltas} faltas de ${resumo.limite} permitidas`}>
              <BarraProgresso valor={(resumo.faltas / resumo.limite) * 100} cor={COR_NIVEL[resumo.nivel]} />
            </div>
          ) : (
            <p className="mt-1 text-sm text-neutral-600">sem limite definido</p>
          )}
        </Cartao>
        <Cartao>
          <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-500">Média</h2>
          <p className="mt-1 font-display text-3xl font-semibold text-dals-800">{media === null ? "—" : fmt(media)}</p>
          <p className="mt-1 text-sm text-neutral-600">
            {materia.mediaMinima === undefined
              ? "sem média mínima definida"
              : `mínima ${fmt(materia.mediaMinima)}${atingiuMedia === null ? "" : atingiuMedia ? " · atingida" : " · abaixo da mínima"}`}
          </p>
        </Cartao>
      </div>

      <Cartao className="mb-6">
        <h2 className="font-display text-xl font-semibold text-dals-800">Aulas</h2>
        {aulas.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-600">Nenhuma aula cadastrada para esta matéria.</p>
        ) : (
          <ul className="mt-3 divide-y divide-neutral-200">
            {aulas.map((a) => (
              <li key={a.id} className="py-3">
                <div className="text-sm font-semibold">
                  {fmtData(a.data)} · {a.inicio}–{a.fim}
                  {a.presenca && <span className="ml-2"><SeloStatus texto={a.presenca === "falta" ? "Falta" : "Presente"} tom={a.presenca === "falta" ? "erro" : "ok"} /></span>}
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
        )}
      </Cartao>

      <Cartao className="mb-6">
        <h2 className="font-display text-xl font-semibold text-dals-800">Avaliações</h2>
        {avaliacoes.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-600">Nenhuma nota lançada.</p>
        ) : (
          <ul className="mt-3 divide-y divide-neutral-200">
            {avaliacoes.map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span>
                  <span className="font-semibold">{v.nome}</span> · nota {fmt(v.nota)} · peso {v.peso.toString().replace(".", ",")}
                </span>
                <Botao variante="fantasma" className="min-h-11 min-w-11" aria-label={`Excluir avaliação ${v.nome}`} onClick={() => excluirAvaliacao(v.id)}>
                  Excluir
                </Botao>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={lancar} className="mt-4 space-y-4">
          <label className="block text-sm font-semibold">
            Nome da avaliação *
            <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} className={campo} />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label className="block text-sm font-semibold">
              Nota (0 a 10) *
              <input value={nota} onChange={(e) => setNota(e.target.value)} inputMode="decimal" className={campo} />
            </label>
            <label className="block text-sm font-semibold">
              Peso *
              <input value={peso} onChange={(e) => setPeso(e.target.value)} inputMode="decimal" className={campo} />
            </label>
          </div>
          {erro && (
            <p role="alert" className="rounded-lg bg-erro-suave p-2 text-sm text-erro">
              {erro}
            </p>
          )}
          <Botao type="submit" className="min-h-11">
            Lançar nota
          </Botao>
        </form>
      </Cartao>

      <Cartao>
        {confirmando ? (
          <div role="alertdialog" aria-label="Confirmar exclusão">
            <p className="text-sm text-neutral-800">
              Excluir <strong>{materia.nome}</strong>? As aulas e as notas desta matéria serão excluídas junto. Não dá para desfazer.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Botao className="min-h-11 !bg-erro hover:!bg-erro/90" onClick={excluir}>
                Confirmar exclusão
              </Botao>
              <Botao variante="secundario" className="min-h-11" onClick={() => setConfirmando(false)}>
                Cancelar
              </Botao>
            </div>
          </div>
        ) : (
          <Botao variante="secundario" className="min-h-11" onClick={() => setConfirmando(true)}>
            Excluir matéria
          </Botao>
        )}
      </Cartao>
    </div>
  );
}
