// Lets TypeScript understand `import Content from "…/lesson.mdx"`.
declare module "*.mdx" {
  import type { ComponentType } from "react";
  const MDXContent: ComponentType;
  export default MDXContent;
  export const frontmatter: Record<string, unknown>;
}
