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
        default:
        return "Unknown";
    }
}

export function objFromPath(path: string[], value: any) {
    if (path.length === 0) {
        return value;
    }
    const root = {} as Record<string, any>;
    let current = root;
    for (let i = 0; i < path.length; i++) {
        const key = path[i];
        if (i === path.length - 1) {
            current[key] = value;
        } else {
            current[key] = {};
            current = current[key];
        }
    }
    return root;
}