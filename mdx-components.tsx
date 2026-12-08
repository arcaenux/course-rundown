import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import type { ComponentProps } from "react";
import Callout from "@/components/ui/Callout";
import Details from "@/components/ui/Details";
import Activity, { ActivityTitle } from "@/components/lesson/Activity";
import Figure from "@/components/mdx/Figure";
import Math from "@/components/mdx/Math";
import Mermaid from "@/components/mdx/Mermaid";
import Chart from "@/components/mdx/Chart";
import Graph from "@/components/mdx/Graph";
import Timeline from "@/components/anim/Timeline";
import { Question, Answer } from "@/components/mdx/Practice";

// Components every lesson can use without importing them.
// Heavy ones (Mermaid, Chart, Graph) load their libraries lazily, so listing
// them here does not slow down lessons that don't use them.
const components: MDXComponents = {
  a: ({ href = "", ...props }: ComponentProps<"a">) =>
    href.startsWith("/") || href.startsWith("#") ? (
      <Link href={href} {...props} />
    ) : (
      <a href={href} target="_blank" rel="noopener noreferrer" {...props} />
    ),
  Callout,
  Details,
  Activity,
  ActivityTitle,
  Figure,
  Math,
  Mermaid,
  Chart,
  Graph,
  Timeline,
  Question,
  Answer,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
