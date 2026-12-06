import Link from "next/link";

const ICONE_JORNAL = "M4 5h12v14H6a2 2 0 0 1-2-2zM16 9h4v8a2 2 0 0 1-2 2M8 9h4M8 13h4";
const ICONE_ALUNO = "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z";

function Icone({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

/**
 * Barra fixa no celular: Jornal ↔ Área do aluno. Aparece nos dois ambientes
 * (público e área reservada) para o aluno ir e voltar com um toque.
 * `areaDoAluno` é o destino da segunda aba: `/inicio` com sessão, `/entrar` sem ela.
 */
export function BarraInferior({ atual, areaDoAluno }: { atual: "jornal" | "aluno"; areaDoAluno: string }) {
  const itens = [
    { chave: "jornal", href: "/", rotulo: "Jornal", icone: ICONE_JORNAL },
    { chave: "aluno", href: areaDoAluno, rotulo: "Área do aluno", icone: ICONE_ALUNO },
  ] as const;

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-2 border-t border-white/10 bg-dals-800 pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {itens.map((item) => {
        const ativo = item.chave === atual;
        return (
          <Link
            key={item.chave}
            href={item.href}
            aria-current={ativo ? "page" : undefined}
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold transition ${
              ativo ? "bg-white/15 text-white" : "text-dals-100/80 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icone d={item.icone} />
            {item.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
