import type { Metadata } from 'next';
import { HomePage } from '@/components/home/HomePage';

export const metadata: Metadata = {
  title: '附近厕所',
  description: '查看你附近的所有公共厕所，快速找到最近的洗手间。',
};

export default function Home() {
  return <HomePage />;
}
