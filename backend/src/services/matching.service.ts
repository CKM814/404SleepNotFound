interface Lifestyle {
  sleep?: 'early' | 'late';
  noise?: 'quiet' | 'loud';
  social?: 'introvert' | 'extrovert';
  diet?: string;
  cleanliness?: number;
  cooking?: boolean;
}

export function calculateMatchScore(
  userA: { lifestyle?: Lifestyle; home_country?: string; major?: string },
  userB: { lifestyle?: Lifestyle; home_country?: string; major?: string },
): number {
  const a: Lifestyle = userA.lifestyle || {};
  const b: Lifestyle = userB.lifestyle || {};

  let score = 0;
  let total = 0;

  total += 6;
  if (a.sleep    && b.sleep    && a.sleep    === b.sleep)    score += 1;
  if (a.noise    && b.noise    && a.noise    === b.noise)    score += 1;
  if (a.social   && b.social   && a.social   === b.social)   score += 1;
  if (a.diet     && b.diet     && a.diet     === b.diet)     score += 1;
  if (typeof a.cooking === 'boolean' && typeof b.cooking === 'boolean' && a.cooking === b.cooking) score += 1;

  if (a.cleanliness != null && b.cleanliness != null) {
    if (Math.abs(a.cleanliness - b.cleanliness) <= 1) score += 1;
  }

  if (userA.home_country && userB.home_country &&
      userA.home_country === userB.home_country) {
    score += 0.5;
    total += 0.5;
  }

  if (userA.major && userB.major) {
    const facultyA = userA.major.split(' ')[0];
    const facultyB = userB.major.split(' ')[0];
    if (facultyA === facultyB) {
      score += 0.5;
      total += 0.5;
    }
  }

  if (total === 0) return 0;
  return Math.min(100, Math.round((score / total) * 100));
}

export function getSharedInterestTags(a: string[] = [], b: string[] = []): string[] {
  const mineLower = new Set(a.map((tag) => tag.trim().toLowerCase()).filter(Boolean));
  const seen = new Set<string>();
  const shared: string[] = [];
  for (const tag of b) {
    const trimmed = tag.trim();
    const key = trimmed.toLowerCase();
    if (key && mineLower.has(key) && !seen.has(key)) {
      seen.add(key);
      shared.push(trimmed);
    }
  }
  return shared;
}

export function countSharedInterests(a: string[] = [], b: string[] = []): number {
  return getSharedInterestTags(a, b).length;
}

export function calculateRecommendationScore(input: {
  compatibility: number;
  sharedInterestTags: string[];
  viewerMajor?: string;
  postMajor?: string;
  viewedByMe: boolean;
  viewedMe: boolean;
  createdAt: string | Date;
}): { score: number; reasons: string[] } {
  const ageHours = Math.max(0, (Date.now() - new Date(input.createdAt).getTime()) / 3_600_000);
  const sharedCount = input.sharedInterestTags.length;
  const interestBoost = Math.min(12, sharedCount * 4);
  const behaviouralBoost = (input.viewedByMe ? 5 : 0) + (input.viewedMe ? 8 : 0);
  const recencyBoost = Math.max(0, 12 * (1 - ageHours / (14 * 24)));

  const majorMatch =
    !!input.viewerMajor &&
    !!input.postMajor &&
    input.viewerMajor.trim().toLowerCase() === input.postMajor.trim().toLowerCase();
  const majorBoost = majorMatch ? 3 : 0;

  const reasons: string[] = [];

  input.sharedInterestTags.slice(0, 2).forEach((tag) => {
    reasons.push(`You both like ${tag}`);
  });
  if (sharedCount > 2) {
    reasons.push(`+${sharedCount - 2} more shared interests`);
  }

  if (majorMatch && input.postMajor) {
    reasons.push(`Studies ${input.postMajor}`);
  }

  if (input.viewedMe) reasons.push('Viewed your post');
  if (input.viewedByMe) reasons.push('You viewed this post');
  if (reasons.length === 0 && recencyBoost >= 6) reasons.push('Recently posted');

  return {
    score: Math.round(
      Math.min(100, input.compatibility * 0.75 + interestBoost + behaviouralBoost + recencyBoost + majorBoost),
    ),
    reasons,
  };
}