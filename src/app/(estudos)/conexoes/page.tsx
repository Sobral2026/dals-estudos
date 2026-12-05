"use client";

import { Cartao, TituloPagina } from "@/components/ui";
import { conexoes, normalizarTag } from "@/lib/academico";
import { useAcademico } from "@/lib/store";

const fmtData = (d: string) => d.split("-").reverse().join("/");

export default function PaginaConexoes() {
  const academico = useAcademico();
  const temas = conexoes(academico);
  const nomeMateria = (id: string) => academico.materias.find((m) => m.id === id)?.nome ?? "Matéria excluída";

  return (
    <div>
      <TituloPagina titulo="Conexões" subtitulo="Temas que aparecem em mais de uma matéria." />

      {temas.length === 0 ? (
        <Cartao>
          <p className="text-sm text-neutral-700">
            As conexões aparecem quando o mesmo tema (tag) é usado em aulas de matérias diferentes. Ao cadastrar aulas no cronograma, use a mesma tag, por exemplo
            &quot;Coração&quot;, em duas matérias para ver a ligação aqui.
          </p>
        </Cartao>
      ) : (
        <ul className="space-y-4">
          {temas.map((t) => {
            const aulas = t.aulaIds
              .map((id) => academico.aulas.find((a) => a.id === id))
              .filter((a): a is NonNullable<typeof a> => a !== undefined);
            const nome = aulas[0]?.tags.find((x) => normalizarTag(x) === t.tag) ?? t.tag;
            return (
              <li key={t.tag}>
                <Cartao>
                  <h2 className="font-display text-xl font-semibold text-dals-800">{nome}</h2>
                  <ul className="mt-2 flex flex-wrap gap-1">
                    {t.materiaIds.map((id) => (
                      <li key={id} className="rounded-full bg-dals-100 px-2 py-0.5 text-xs text-dals-800">
                        {nomeMateria(id)}
                      </li>
                    ))}
                  </ul>
                  <ul className="mt-3 divide-y divide-neutral-200">
                    {aulas
                      .sort((x, y) => (x.data + x.inicio).localeCompare(y.data + y.inicio))
                      .map((a) => (
                        <li key={a.id} className="py-2 text-sm">
                          <span className="font-semibold">
                            {fmtData(a.data)} · {nomeMateria(a.materiaId)}
                          </span>
                          {a.conteudo && <span className="text-neutral-700"> — {a.conteudo}</span>}
                        </li>
                      ))}
                  </ul>
                </Cartao>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
