import type { Metadata } from 'next';
import { ToiletDetailClient } from '@/components/toilet/ToiletDetailClient';

export const metadata: Metadata = {
  title: '厕所详情',
  description: '查看厕所的地址、开放时间、费用与设施详情。',
};

export default function ToiletDetailPage({
  params,
}: {
  params: { id: string };
}) {
  return <ToiletDetailClient id={params.id} />;
}
