import { isValidElement, type ReactNode } from "react";
import GithubSlugger from "github-slugger";

/** Plain text of a React node tree (used to build heading ids). */
export function textOf(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

/** Same algorithm as rehype-slug and the content script, so ids always match the TOC. */
export function slugify(text: string): string {
  return new GithubSlugger().slug(text.replace(/\s+/g, " ").trim());
}
