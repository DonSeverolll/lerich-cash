'use client';

import { useEffect, useRef, useState } from 'react';
import { Bot, Eraser, SendHorizontal, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

import { chamarApi } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

interface Mensagem {
  role: 'user' | 'assistant';
  content: string;
}

const SUGESTOES = [
  'Quanto eu gastei este mês?',
  'Em que categoria eu mais gastei?',
  'Compare meus gastos deste mês com o mês passado.',
  'Quanto as assinaturas comprometem por mês?',
  'Tenho lançamentos pendentes?',
];

const LIMITE_CARACTERES = 2000;

export function AssistantView({ nome, disponivel }: { nome: string; disponivel: boolean }) {
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState('');
  const [pensando, setPensando] = useState(false);
  const fimRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fimRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [mensagens, pensando]);

  async function enviar(pergunta: string) {
    const conteudo = pergunta.trim();
    if (!conteudo || pensando) return;

    const historico: Mensagem[] = [...mensagens, { role: 'user', content: conteudo }];
    setMensagens(historico);
    setTexto('');
    setPensando(true);

    const resposta = await chamarApi<{ resposta: string }>('/api/financas/assistente', {
      method: 'POST',
      body: JSON.stringify({ mensagens: historico }),
    });
    setPensando(false);

    if (!resposta.ok) {
      toast.error(resposta.erro);
      // Devolve a pergunta para o campo, para o cliente tentar de novo sem redigitar.
      setMensagens(mensagens);
      setTexto(conteudo);
      return;
    }

    setMensagens([...historico, { role: 'assistant', content: resposta.dados.resposta }]);
  }

  if (!disponivel) {
    return (
      <EmptyState
        icone={<Bot className="h-6 w-6" />}
        titulo="Assistente indisponível"
        descricao="O assistente de contas ainda não foi ativado neste site. Peça ao administrador para configurar a chave da IA."
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-gold-300" />
              Assistente de contas
            </CardTitle>
            <CardDescription>
              Pergunte sobre seus gastos, receitas, contas e assinaturas. Ele só enxerga os seus lançamentos e
              não altera nada.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            onClick={() => setMensagens([])}
            disabled={!mensagens.length || pensando}
          >
            <Eraser className="h-4 w-4" />
            Nova conversa
          </Button>
        </CardHeader>

        <CardContent className="space-y-4 pt-0">
          <div
            className="max-h-[55vh] min-h-[16rem] space-y-3 overflow-y-auto rounded-2xl border border-onyx-50/5 bg-onyx-950/35 p-4"
            aria-live="polite"
          >
            {!mensagens.length ? (
              <div className="flex flex-col items-center gap-4 py-8 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-gold-500/25 bg-gold-500/10 text-gold-300">
                  <Bot className="h-6 w-6" />
                </span>
                <p className="max-w-md text-sm text-onyx-300">
                  Olá, {nome}! Posso montar um resumo do mês, mostrar onde você mais gastou ou comparar períodos.
                  Escolha uma sugestão ou escreva sua pergunta.
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {SUGESTOES.map((sugestao) => (
                    <button
                      key={sugestao}
                      type="button"
                      onClick={() => enviar(sugestao)}
                      className="rounded-full border border-gold-500/25 bg-gold-500/5 px-3 py-1.5 text-xs text-gold-100 transition hover:border-gold-500/50 hover:bg-gold-500/10"
                    >
                      {sugestao}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {mensagens.map((mensagem, indice) => (
              <div
                key={indice}
                className={cn('flex', mensagem.role === 'user' ? 'justify-end' : 'justify-start')}
              >
                <div
                  className={cn(
                    'max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed',
                    mensagem.role === 'user'
                      ? 'border border-gold-500/30 bg-gold-500/10 text-gold-50'
                      : 'border border-onyx-50/10 bg-onyx-950/60 text-onyx-100',
                  )}
                >
                  {mensagem.content}
                </div>
              </div>
            ))}

            {pensando ? (
              <div className="flex justify-start">
                <div className="flex items-center gap-1.5 rounded-2xl border border-onyx-50/10 bg-onyx-950/60 px-4 py-3">
                  <span className="sr-only">O assistente está respondendo</span>
                  {[0, 150, 300].map((atraso) => (
                    <span
                      key={atraso}
                      className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold-300"
                      style={{ animationDelay: `${atraso}ms` }}
                    />
                  ))}
                </div>
              </div>
            ) : null}
            <div ref={fimRef} />
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              enviar(texto);
            }}
            className="flex flex-col gap-2 sm:flex-row sm:items-end"
          >
            <label htmlFor="assistente-pergunta" className="sr-only">
              Sua pergunta
            </label>
            <textarea
              id="assistente-pergunta"
              value={texto}
              onChange={(event) => setTexto(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  enviar(texto);
                }
              }}
              rows={2}
              maxLength={LIMITE_CARACTERES}
              placeholder="Ex.: Quanto gastei com alimentação em novembro?"
              className="min-h-[2.75rem] w-full resize-none rounded-xl border border-gold-500/20 bg-onyx-950/60 px-3 py-2 text-sm text-onyx-100 outline-none transition placeholder:text-onyx-500 focus-visible:border-gold-500/60 focus-visible:ring-2 focus-visible:ring-gold-500/40"
            />
            <Button type="submit" carregando={pensando} disabled={!texto.trim()} className="sm:h-11">
              {pensando ? null : <SendHorizontal className="h-4 w-4" />}
              Enviar
            </Button>
          </form>
          <p className="text-xs text-onyx-500">
            As respostas são geradas por IA a partir dos seus lançamentos e podem conter erros. Confira os valores
            nas telas do painel.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
