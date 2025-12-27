import { TTDirType, TTNode } from "tempstack/types/report";

export function nodeTypeDisplayName(nodeType: TTNode["nodeType"]): string {
    switch (nodeType) {
        case "template-literal":
        return "Literal Template";
        case "template-function":
        return "Template Function";
        case "dir":
        return "Directory";
        default:
        return "Unknown";
    }
}

export function nodeTypeDisplayNameShort(nodeType: TTNode["nodeType"]): string {
    switch (nodeType) {
        case "template-literal":
        return "Literal";
        case "template-function":
        return "Function";
        case "dir":
        return "Directory";
        default:
        return "Unknown";
    }
}

export function dirTypeDisplayName(dirType: TTDirType): string {
    switch (dirType) {
        case "root":
        return "Root Directory";
        case "anchor-dir":
        return "Anchor Directory";
        case "group-dir":
        return "Group Directory";
        case "hidden-dir":
        return "Hidden Directory";
        case "array-dir":
        return "Array Directory";
        default:
        return "Unknown";
    }
}
export function dirTypeDisplayNameShort(dirType: TTDirType): string {
    switch (dirType) {
        case "root":
        return "Root";
        case "anchor-dir":
        return "Anchor";
        case "group-dir":
        return "Group";
        case "hidden-dir":
        return "Hidden";
        case "array-dir":
        return "Array";
        default:
        return "Unknown";
    }
}

const ARRAY_SEG = "[]";
type ObjFromPathOpts = {
  /** If true, ignore the last path segment (useful when last is a template/tag). */
  dropLast?: boolean;
};

/**
 * Build a nested “shape” object showing where a fragment lands.
 * Special segment "[]" means: this level is an array.
 *
 * Example:
 *   objFromPath(["array-tests","colors","[]","palette"], value, { dropLast: true })
 *   => { "array-tests": { "colors": [] } }
 *
 * Example (show deeper structure under array element):
 *   objFromPath(["a","b","[]","c"], value, { dropLast: true })
 *   => { a: { b: [ { c: {} } ] } }
 */
export function objFromPath(path: string[], value: any, opts: ObjFromPathOpts = {}) {
  const segs = opts.dropLast ? path.slice(0, -1) : path.slice();

  if (segs.length === 0) return value;

  const root: any = {};
  let cur: any = root;

  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i];
    const next = i + 1 < segs.length ? segs[i + 1] : undefined;
    const isLast = i === segs.length - 1;

    // "[]" means: current container should be an array, and we descend into element[0]
    if (seg === ARRAY_SEG) {
      // If we're at root and first seg is [], represent root as array.
      // (rare but keep it coherent)
      if (cur === root && Object.keys(root).length === 0) {
        // convert root object into array-like representation
        // by mutating: root.__rootArray? no; easiest is to return array directly
        // but for simplicity: just treat root as { "[]": [...] } if you ever hit this
        // (you probably won't)
      }

      if (!Array.isArray(cur)) {
        // caller should have created an array in the parent slot, but be defensive
        // (no-op if already array)
      }

      if (isLast) {
        // array itself is the landing point
        return root;
      }

      // ensure a representative element exists
      if (cur.length === 0) cur.push({});
      cur = cur[0];
      continue;
    }

    // Normal key segment
    if (isLast) {
      cur[seg] = value;
      break;
    }

    // Decide whether next container is object or array (based on next segment)
    const shouldBeArray = next === ARRAY_SEG;

    if (cur[seg] === undefined) {
      cur[seg] = shouldBeArray ? [] : {};
    } else {
      // if something exists but mismatches, overwrite for UI-shape purposes
      if (shouldBeArray && !Array.isArray(cur[seg])) cur[seg] = [];
      if (!shouldBeArray && (cur[seg] === null || typeof cur[seg] !== "object" || Array.isArray(cur[seg])))
        cur[seg] = {};
    }

    cur = cur[seg];

    // If next is "[]", loop will handle it; but we need to be positioned at the array.
    // That happens naturally because we set cur[seg] to [] above.
  }

  return root;
}
type LandingOpts = {
  /** If true, show the template as an array element push at the last [] */
  arrayContributor?: boolean;
};

export function objFromLanding(path: string[], value: any, opts: LandingOpts = {}) {
  const base = objFromPath(path, value, { dropLast: false });

  if (!opts.arrayContributor) return base;

  // Find the last [] in the path and replace that array with [..., value]
  // (representative UI only)
  const lastArrIdx = path.lastIndexOf(ARRAY_SEG);
  if (lastArrIdx === -1) return base; // defensive

  // Walk the base object down to the array container that corresponds to that []
  let cur: any = base;
  for (let i = 0; i < path.length; i++) {
    const seg = path[i];

    if (seg === ARRAY_SEG) {
      // At the array container
      if (!Array.isArray(cur)) {
        // In objFromPath we usually store arrays at the previous key,
        // so cur might be the parent object. Try to step into [0] shape.
        // If this happens, just bail out to avoid weird UI.
        return base;
      }

      // If this is the last [] in the path, show push semantics
      if (i === lastArrIdx) {
        return replaceArrayAtCurrent(base, cur, value);
      }

      // otherwise descend into representative element
      cur = cur[0];
      continue;
    }

    // normal object key
    cur = cur?.[seg];
  }

  return base;
}

// Replace a specific array reference with [..., value] by mutating the array in-place.
function replaceArrayAtCurrent(root: any, arrRef: any[], value: any) {
  // show: [..., this]
  arrRef.length = 0;
  arrRef.push("...", value);
  return root;
}
function isGroupOrHiddenSeg(seg: string, cfg: { groupDirPrefix: string }, hiddenPrefix = ".") {
  // If groupDirPrefix === ".", then "."-prefixed dirs are groups (and thus filtered).
  // If groupDirPrefix !== ".", then "."-prefixed dirs are treated as hidden and filtered too.
  return seg.startsWith(cfg.groupDirPrefix) || seg.startsWith(hiddenPrefix);
}
/**
 * Returns a path suitable for UI placement:
 * - keeps ARRAY_SEG ("[]")
 * - removes group dirs + hidden dirs
 * - optionally drops the leaf name for templates
 */
export function displayPathFromNode(
  node: { nodeType: string; localPath: string[] },
  cfg: { groupDirPrefix: string },
  opts: { dropLeafName?: boolean } = {}
): string[] {
  const dropLeaf =
    opts.dropLeafName ??
    (node.nodeType === "template-literal" || node.nodeType === "template-function");

  const segs = dropLeaf ? node.localPath.slice(0, -1) : node.localPath;

  return segs.filter((seg) => {
    if (seg === ARRAY_SEG) return true;
    return !isGroupOrHiddenSeg(seg, cfg, ".");
  });
}