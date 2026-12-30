import {
  BedDouble,
  BookOpen,
  Building2,
  FlaskConical,
  GraduationCap,
  Mic2,
  Utensils,
  type LucideIcon,
} from 'lucide-react';
import { LocationCategory } from '../types/campus';

export function getCategoryIcon(category: LocationCategory): LucideIcon {
  switch (category) {
    case 'library':
      return BookOpen;
    case 'classroom':
      return GraduationCap;
    case 'lab':
      return FlaskConical;
    case 'canteen':
      return Utensils;
    case 'hostel':
      return BedDouble;
    case 'auditorium':
      return Mic2;
    case 'administration':
      return Building2;
    default:
      return Building2;
  }
}

/** Crisp SVG path strings for custom Leaflet DivIcon building markers */
export function getCategorySvgPath(category: LocationCategory): string {
  switch (category) {
    case 'library':
      return '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>';
    case 'classroom':
      return '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>';
    case 'lab':
      return '<path d="M10 2v7.31L4.7 19.5A2 2 0 0 0 6.5 22h11a2 2 0 0 0 1.8-2.5L14 9.31V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/>';
    case 'canteen':
      return '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>';
    case 'hostel':
      return '<path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M12 4v6"/><path d="M2 18h20"/>';
    case 'auditorium':
      return '<path d="m12 8-9.04 9.06a2.82 2.82 0 1 0 3.98 3.98L16 12"/><circle cx="17" cy="7" r="5"/>';
    case 'administration':
      return '<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>';
    default:
      return '<circle cx="12" cy="12" r="6"/>';
  }
}
