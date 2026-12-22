/**
 * Alfa rule filter built from a profile's rule tags.
 *
 * Alfa's Audit.run() has no tag option; it selects rules with include and
 * exclude predicates. This maps WCAG tags (wcag2a, wcag21aa, wcag22aa, ...) to
 * the WCAG version and conformance level pairs a profile allows, and excludes
 * Alfa rules with no success criterion in those pairs. A rule tied to a
 * criterion that is new in WCAG 2.2 is left out unless a wcag22 tag is set.
 * Rules mapped to no criterion (ARIA and best-practice checks) run only when
 * the profile has `best-practice`.
 */

const TAG_PATTERN = /^wcag2(\d?)(a{1,3})$/;

/**
 * Gets the WCAG version and level pairs the tags allow.
 *
 * @param {string[]} tags
 *   Profile rule tags.
 *
 * @return {Set<string>}
 *   Pairs such as "2.0:A" and "2.1:AA".
 */
export function allowedPairs(tags) {
  const pairs = new Set();
  for (const tag of tags) {
    const match = TAG_PATTERN.exec(tag);
    if (match) {
      pairs.add(`2.${match[1] || "0"}:${match[2].toUpperCase()}`);
    }
  }
  return pairs;
}

/**
 * Gets the WCAG version and level pairs of an Alfa rule's success criteria.
 *
 * @param {object} rule
 *   An Alfa rule.
 *
 * @return {Set<string>}
 *   Pairs such as "2.1:AA"; empty when the rule maps to no criterion.
 */
export function rulePairs(rule) {
  const pairs = new Set();
  for (const requirement of rule.requirements) {
    // WCAG criteria have a chapter (e.g. "2.5.5") and a level per version.
    if (typeof requirement.chapter === "string" && requirement.level) {
      for (const [level, versions] of requirement.level.toJSON()) {
        for (const version of versions) {
          pairs.add(`${version}:${level}`);
        }
      }
    }
  }
  return pairs;
}

/**
 * Builds the exclude predicate for Audit.run({ rules: { exclude } }).
 *
 * @param {string[]} tags
 *   Profile rule tags.
 * @param {boolean} includeUnmapped
 *   Whether rules with no WCAG criterion should run.
 *
 * @return {function(object): boolean}
 *   TRUE for rules the profile leaves out.
 */
export function buildAlfaExclude(tags, includeUnmapped) {
  const allowed = allowedPairs(tags);
  return (rule) => {
    const pairs = rulePairs(rule);
    if (pairs.size === 0) {
      return !includeUnmapped;
    }
    return ![...pairs].some((pair) => allowed.has(pair));
  };
}
