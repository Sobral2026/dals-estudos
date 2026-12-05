"use client";

import Link from "next/link";
import { useState } from "react";
import { AvisoExemplo, BarraProgresso, Botao, Cartao, SeloStatus, TituloPagina } from "@/components/ui";
import { faltasPorMateria, mediaMateria } from "@/lib/academico";
import { cadastrarMateria, useAcademico } from "@/lib/store";

const campo = "mt-1 min-h-11 w-full rounded-lg border border-neutral-300 px-3 py-2.5 font-normal outline-none focus:border-dals-600";

const COR_NIVEL = { "sem-limite": "bg-neutral-400", ok: "bg-ok", atencao: "bg-alerta", estourou: "bg-erro" } as const;
const TOM_NIVEL = { "sem-limite": "neutro", ok: "ok", atencao: "alerta", estourou: "erro" } as const;
const ROTULO_NIVEL = { "sem-limite": "Sem limite", ok: "Dentro do limite", atencao: "Atenção", estourou: "Limite excedido" } as const;

export default function PaginaMaterias() {
  const academico = useAcademico();
  const [nome, setNome] = useState("");
  const [limite, setLimite] = useState("");
  const [minima, setMinima] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  const resumos = faltasPorMateria(academico);

  function cadastrar(e: React.FormEvent) {
    e.preventDefault();
    const n = nome.trim();
    if (!n) return setErro("Informe o nome da matéria.");
    let limiteFaltas: number | undefined;
    if (limite.trim()) {
      limiteFaltas = Number(limite.trim());
      if (!Number.isInteger(limiteFaltas) || limiteFaltas < 1) return setErro("O limite de faltas deve ser um número inteiro maior ou igual a 1.");
    }
    let mediaMinima: number | undefined;
    if (minima.trim()) {
      mediaMinima = Number(minima.trim().replace(",", "."));
      if (!Number.isFinite(mediaMinima) || mediaMinima < 0 || mediaMinima > 10) return setErro("A média mínima deve estar entre 0 e 10.");
    }
    cadastrarMateria({ nome: n, limiteFaltas, mediaMinima });
    setNome("");
    setLimite("");
    setMinima("");
    setErro(null);
  }

  return (
    <div>
      <TituloPagina titulo="Matérias" subtitulo="Acompanhe faltas e notas de cada matéria." />
      <AvisoExemplo>Limites e médias são os que você digita; confira com o regulamento da FMC.</AvisoExemplo>

      {academico.materias.length === 0 ? (
        <p className="mb-6 text-base font-semibold text-dals-800">Cadastre suas matérias para começar</p>
      ) : (
        <ul className="mb-8 grid gap-4 sm:grid-cols-2">
          {academico.materias.map((m) => {
            const r = resumos.find((x) => x.materiaId === m.id);
            if (!r) return null;
            const { media } = mediaMateria(academico, m.id);
            const pct = r.limite ? (r.faltas / r.limite) * 100 : 0;
            return (
              <li key={m.id}>
                <Cartao>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display text-xl font-semibold text-dals-800">
                      <Link href={`/materias/${m.id}`} className="inline-flex min-h-11 items-center hover:underline">
                        {m.nome}
                      </Link>
                    </h2>
                    <SeloStatus texto={ROTULO_NIVEL[r.nivel]} tom={TOM_NIVEL[r.nivel]} />
                  </div>
                  <div className="mt-3 text-sm text-neutral-700">
                    <span className="font-semibold">Faltas:</span>{" "}
                    {r.limite !== undefined ? `${r.faltas} de ${r.limite}` : `${r.faltas} · sem limite definido`}
                  </div>
                  {r.limite !== undefined && (
                    <div className="mt-2" role="img" aria-label={`${r.faltas} faltas de ${r.limite} permitidas`}>
                      <BarraProgresso valor={pct} cor={COR_NIVEL[r.nivel]} />
                    </div>
                  )}
                  <div className="mt-3 text-sm text-neutral-700">
                    <span className="font-semibold">Média:</span> {media === null ? "—" : media.toFixed(1).replace(".", ",")}
                  </div>
                </Cartao>
              </li>
            );
          })}
        </ul>
      )}

      <Cartao>
        <h2 className="font-display text-xl font-semibold text-dals-800">Nova matéria</h2>
        <form onSubmit={cadastrar} className="mt-3 space-y-4">
          <label className="block text-sm font-semibold">
            Nome *
            <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} className={campo} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold">
              Limite de faltas (opcional)
              <input value={limite} onChange={(e) => setLimite(e.target.value)} inputMode="numeric" placeholder="Ex.: 8" className={campo} />
            </label>
            <label className="block text-sm font-semibold">
              Média mínima, de 0 a 10 (opcional)
              <input value={minima} onChange={(e) => setMinima(e.target.value)} inputMode="decimal" placeholder="Ex.: 7" className={campo} />
            </label>
          </div>
          {erro && (
            <p role="alert" className="rounded-lg bg-erro-suave p-2 text-sm text-erro">
              {erro}
            </p>
          )}
          <Botao type="submit" className="min-h-11">
            Cadastrar matéria
          </Botao>
        </form>
      </Cartao>
    </div>
  );
}
