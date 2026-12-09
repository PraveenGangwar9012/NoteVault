export type NeonAccent =
  | 'indigo-cyan'
  | 'violet-magenta'
  | 'emerald-cyan'
  | 'amber-rose'
  | 'sky-indigo';

export type SubjectVisualKind =
  | 'algorithms'
  | 'os'
  | 'networks'
  | 'database'
  | 'ai'
  | 'systems'
  | 'math'
  | 'electronics'
  | 'programming'
  | 'design'
  | 'science'
  | 'commerce'
  | 'humanities'
  | 'general';

export interface SubjectVisualMeta {
  kind: SubjectVisualKind;
  accent: NeonAccent;
  shortLabel: string;
}

/**
 * Maps a school or college subject name to a deterministic thematic visual
 * category and matching neon accent palette.
 */
export function resolveSubjectVisual(subject: string): SubjectVisualMeta {
  const s = subject.toLowerCase();

  if (
    s.includes('data structure') ||
    s.includes('algorithm') ||
    s.includes('discrete') ||
    s.includes('theory of computation')
  ) {
    return {
      kind: 'algorithms',
      accent: 'indigo-cyan',
      shortLabel: 'Graph & Trees',
    };
  }

  if (
    s.includes('digital electronics') ||
    s.includes('digital logic') ||
    s.includes('analog electronics') ||
    s.includes('electrical') ||
    s.includes('signals') ||
    s.includes('control system') ||
    s.includes('vlsi')
  ) {
    return {
      kind: 'electronics',
      accent: 'amber-rose',
      shortLabel: 'Circuits & Logic',
    };
  }

  if (
    s.includes('java') ||
    s.includes('python') ||
    s.includes('c++') ||
    s.includes('c & c++') ||
    s.includes('object-oriented') ||
    s.includes('programming')
  ) {
    return {
      kind: 'programming',
      accent: 'sky-indigo',
      shortLabel: 'Code & OOP',
    };
  }

  if (
    s.includes('design thinking') ||
    s.includes('ui/ux') ||
    s.includes('graphics') ||
    s.includes('cad')
  ) {
    return {
      kind: 'design',
      accent: 'violet-magenta',
      shortLabel: 'Design & Ideation',
    };
  }

  if (
    s.includes('mathematics') ||
    s.includes('calculus') ||
    s.includes('algebra') ||
    s.includes('probability') ||
    s.includes('statistics')
  ) {
    return {
      kind: 'math',
      accent: 'indigo-cyan',
      shortLabel: 'Calculus & Math',
    };
  }

  if (
    s.includes('operating') ||
    s.includes('kernel') ||
    s.includes('compiler') ||
    s.includes('microprocessor') ||
    s.includes('architecture')
  ) {
    return {
      kind: 'os',
      accent: 'violet-magenta',
      shortLabel: 'Systems & Kernel',
    };
  }

  if (
    s.includes('network') ||
    s.includes('security') ||
    s.includes('cryptography') ||
    s.includes('distributed') ||
    s.includes('cloud')
  ) {
    return {
      kind: 'networks',
      accent: 'sky-indigo',
      shortLabel: 'Network Topology',
    };
  }

  if (
    s.includes('database') ||
    s.includes('dbms') ||
    s.includes('sql') ||
    s.includes('storage')
  ) {
    return {
      kind: 'database',
      accent: 'emerald-cyan',
      shortLabel: 'Relational Schema',
    };
  }

  if (
    s.includes('artificial') ||
    s.includes('machine learning') ||
    s.includes('neural') ||
    s.includes('deep learning') ||
    s.includes('intelligence')
  ) {
    return {
      kind: 'ai',
      accent: 'amber-rose',
      shortLabel: 'Neural Compute',
    };
  }

  if (
    s.includes('physics') ||
    s.includes('chemistry') ||
    s.includes('biology') ||
    s.includes('biotech') ||
    s.includes('environmental') ||
    s.includes('thermodynamics') ||
    s.includes('fluid') ||
    s.includes('mechanics') ||
    s.includes('materials') ||
    s.includes('surveying')
  ) {
    return {
      kind: 'science',
      accent: 'emerald-cyan',
      shortLabel: 'Applied Science',
    };
  }

  if (
    s.includes('accountancy') ||
    s.includes('economics') ||
    s.includes('business') ||
    s.includes('financial') ||
    s.includes('marketing') ||
    s.includes('entrepreneurship') ||
    s.includes('organizational')
  ) {
    return {
      kind: 'commerce',
      accent: 'amber-rose',
      shortLabel: 'Commerce & Econ',
    };
  }

  if (
    s.includes('english') ||
    s.includes('history') ||
    s.includes('geography') ||
    s.includes('political') ||
    s.includes('psychology') ||
    s.includes('sociology') ||
    s.includes('philosophy') ||
    s.includes('law')
  ) {
    return {
      kind: 'humanities',
      accent: 'violet-magenta',
      shortLabel: 'Humanities & Arts',
    };
  }

  if (
    s.includes('software') ||
    s.includes('web') ||
    s.includes('embedded')
  ) {
    return {
      kind: 'systems',
      accent: 'indigo-cyan',
      shortLabel: 'Architecture',
    };
  }

  return {
    kind: 'general',
    accent: 'indigo-cyan',
    shortLabel: 'Academic Notes',
  };
}

/**
 * Determines whether a section should enter the "reached" pop-out state
 * based on IntersectionObserver visibility ratio and viewport bounds.
 */
export function isSectionReached(
  intersectionRatio: number,
  top: number,
  bottom: number,
  viewportHeight: number
): boolean {
  if (viewportHeight <= 0) return false;
  if (intersectionRatio >= 0.35) return true;
  const centerBandTop = viewportHeight * 0.18;
  const centerBandBottom = viewportHeight * 0.82;
  return top <= centerBandBottom && bottom >= centerBandTop && intersectionRatio > 0.08;
}
