import {
  Activity, Baby, Flower, HeartPulse, Pill, ShieldPlus, Sparkles, Stethoscope, ThermometerSnowflake, type LucideIcon,
} from 'lucide-react';
import { CATEGORIES } from '../../shared/config';

const MAP: Record<string, LucideIcon> = {
  pill: Pill,
  'thermometer-snowflake': ThermometerSnowflake,
  'shield-plus': ShieldPlus,
  sparkles: Sparkles,
  activity: Activity,
  'heart-pulse': HeartPulse,
  flower: Flower,
  baby: Baby,
  stethoscope: Stethoscope,
};

export function CategoryIcon({ id, size = 22 }: { id: string; size?: number }) {
  const cat = CATEGORIES.find((c) => c.id === id);
  const I = (cat && MAP[cat.icon]) || Pill;
  return <I size={size} strokeWidth={2} />;
}

export function categoryColor(id: string): string {
  return CATEGORIES.find((c) => c.id === id)?.color || '#10b981';
}
