import type { Metadata } from 'next';
import { QuestsView } from '@/components/QuestsView';

export const metadata: Metadata = { title: '每日任务 Daily quests' };

export default function QuestsPage() {
  return <QuestsView />;
}
