import { NextResponse } from 'next/server';
import { z } from 'zod';

import { LIMITE_CARACTERES, LIMITE_MENSAGENS, perguntarAoAssistente } from '@/lib/server/assistente';
import { corpoJson, erroDeValidacao, exigirSessao } from '@/lib/server/http';
import { consumirCota } from '@/lib/server/rate-limit';
import { carregarFinancas } from '@/lib/server/store';

const schema = z.object({
  mensagens: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(LIMITE_CARACTERES, 'Mensagem longa demais.'),
      }),
    )
    .min(1, 'Escreva uma pergunta.')
    .refine((lista) => lista[lista.length - 1]?.role === 'user', 'A última mensagem precisa ser sua.'),
});

/** 30 perguntas a cada 10 minutos por cliente. */
const LIMITE = 30;
const JANELA_MS = 10 * 60 * 1000;

export async function POST(request: Request) {
  const auth = await exigirSessao();
  if ('erro' in auth) return auth.erro;

  const parsed = schema.safeParse(await corpoJson(request));
  if (!parsed.success) return erroDeValidacao(parsed.error);

  const cota = consumirCota(`assistente:${auth.sessao.id}`, LIMITE, JANELA_MS);
  if (!cota.allowed) {
    return NextResponse.json(
      { error: `Limite de perguntas atingido. Tente de novo em ${Math.ceil(cota.retryAfterSeconds / 60)} min.` },
      { status: 429, headers: { 'Retry-After': String(cota.retryAfterSeconds) } },
    );
  }

  // Só as últimas trocas seguem para o modelo, e sempre começando por uma pergunta.
  let historico = parsed.data.mensagens.slice(-LIMITE_MENSAGENS);
  while (historico.length && historico[0].role !== 'user') historico = historico.slice(1);

  // Os dados vêm do id da sessão — nunca de algo enviado pelo navegador.
  const dados = await carregarFinancas(auth.sessao.id);
  const resposta = await perguntarAoAssistente(dados, historico);

  if (!resposta.ok) return NextResponse.json({ error: resposta.erro }, { status: resposta.status });
  return NextResponse.json({ resposta: resposta.texto });
}
