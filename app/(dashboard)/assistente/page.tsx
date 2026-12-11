import type { Metadata } from 'next';

import { requireSession } from '@/lib/auth/server';
import { assistenteConfigurado } from '@/lib/server/assistente';
import { AssistantView } from '@/components/assistant-view';

export const metadata: Metadata = { title: 'Assistente' };

export default async function AssistentePage() {
  const sessao = await requireSession('/assistente');
  return <AssistantView nome={sessao.nome.split(' ')[0] ?? sessao.nome} disponivel={assistenteConfigurado()} />;
}
