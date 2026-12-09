import type { ComponentType } from 'react';
import { Briefcase, CircleUser, CodeXml, GraduationCap, Mail, Trophy, type LucideProps } from 'lucide-react';
import type { ClusterType } from '../../types/graph';

const ICONS: Record<ClusterType, ComponentType<LucideProps>> = {
  root: CircleUser,
  education: GraduationCap,
  experience: Briefcase,
  honors: Trophy,
  skills: CodeXml,
  contact: Mail,
};

/** Lucide icon representing a cluster. */
export function ClusterIcon({ cluster, ...props }: { cluster: ClusterType } & LucideProps) {
  const Icon = ICONS[cluster];
  return <Icon aria-hidden="true" {...props} />;
}
