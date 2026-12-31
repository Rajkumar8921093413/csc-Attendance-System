export interface CategorizableCourse {
  id: string | number;
  name?: string;
  course_name?: string;
  level?: string | null;
}

export const COURSE_CATEGORY_ORDER = [
  'Programming & Languages',
  'Web & Full Stack',
  'Office & Accounting',
  'Design & Multimedia',
  'Other Courses',
] as const;

export type CourseCategoryGroup = (typeof COURSE_CATEGORY_ORDER)[number];

export function categorizeCourseName(courseName: string, level?: string | null): CourseCategoryGroup {
  const hay = `${courseName} ${level || ''}`.toLowerCase();

  if (
    /\b(html|css|react|angular|vue|node|express|javascript|typescript|bootstrap|tailwind|full\s*stack|web|django|laravel|next)\b/.test(
      hay
    )
  ) {
    return 'Web & Full Stack';
  }

  if (
    /\b(python|java|c\s*&?\s*c\+\+|c\+\+|c#|csharp|dotnet|\.net|php|ruby|rust|golang|sql|mysql|mongodb|oracle|database|dsa|programming)\b/.test(
      hay
    )
  ) {
    return 'Programming & Languages';
  }

  if (
    /\b(ms[\s-]*office|office|excel|word|powerpoint|tally|gst|account|sap|typing|dtp)\b/.test(
      hay
    )
  ) {
    return 'Office & Accounting';
  }

  if (
    /\b(photoshop|illustrator|coreldraw|figma|ui\/ux|ux|video|premiere|after\s*effects|autocad|3ds|cad|design|multimedia)\b/.test(
      hay
    )
  ) {
    return 'Design & Multimedia';
  }

  return 'Other Courses';
}

export function groupCoursesByCategory<T extends CategorizableCourse>(
  courses: T[]
): Array<{ category: CourseCategoryGroup; items: T[] }> {
  const buckets = new Map<CourseCategoryGroup, T[]>();
  COURSE_CATEGORY_ORDER.forEach((cat) => buckets.set(cat, []));

  for (const item of courses) {
    const label = String(item.course_name || item.name || '').trim();
    const cat = categorizeCourseName(label, item.level);
    buckets.get(cat)!.push(item);
  }

  return COURSE_CATEGORY_ORDER
    .map((cat) => ({ category: cat, items: buckets.get(cat) || [] }))
    .filter((group) => group.items.length > 0);
}
