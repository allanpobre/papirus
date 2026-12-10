import { Dices, Earth, Feather, Sparkles, type LucideIcon } from 'lucide-react'
import { PERFIS, type Perfil } from '../logic/perfil'

const ICON: Record<Exclude<Perfil, 'nenhum'>, LucideIcon> = { escrever: Feather, mundo: Earth, mesa: Dices }

/**
 * A primeira tela de quem chega (plano 08, fase 1): uma pergunta só, com o "Pular" à vista.
 * A resposta escolhe só o ponto de partida; nada fica trancado (troca-se em Ajustes › Menu e ajuda).
 */
export function ProfileQuestion({
  onPick,
  onSample,
  onSkip,
  sampleOpen,
}: {
  onPick: (perfil: Exclude<Perfil, 'nenhum'>) => void
  onSample: () => void
  onSkip: () => void
  /** O exemplo já foi aberto neste aparelho: a última opção volta para ele. */
  sampleOpen?: boolean
}) {
  return (
    <section className="perfil-pergunta" aria-labelledby="perfil-titulo">
      <h1 id="perfil-titulo">O que você quer fazer no Papirus?</h1>
      <p className="lede">Assim o app já abre no lugar certo. Dá para trocar depois, em Ajustes, e nada fica trancado.</p>
      <ul className="perfil-opcoes">
        {PERFIS.map((p) => {
          const Icon = ICON[p.id]
          return (
            <li key={p.id}>
              <button type="button" className={`perfil-opcao perfil-${p.id}`} onClick={() => onPick(p.id)}>
                <Icon size={22} aria-hidden="true" className="perfil-icone" />
                <span className="perfil-nome">{p.label}</span>
                <span className="perfil-dica">{p.hint}</span>
              </button>
            </li>
          )
        })}
        <li>
          <button type="button" className="perfil-opcao perfil-conhecer" onClick={onSample}>
            <Sparkles size={22} aria-hidden="true" className="perfil-icone" />
            <span className="perfil-nome">{sampleOpen ? 'Voltar ao exemplo' : 'Só quero conhecer'}</span>
            <span className="perfil-dica">{sampleOpen ? 'O Mágico de Oz continua onde você parou.' : 'Abre um mundo pronto: O Mágico de Oz, com o livro, as fichas e o mapa.'}</span>
          </button>
        </li>
      </ul>
      <button type="button" className="btn btn-ghost btn-sm perfil-pular" onClick={onSkip}>
        Pular esta pergunta
      </button>
    </section>
  )
}
