import type { ReactNode } from "react";
import {
  Activity,
  BookOpen,
  Boxes,
  FlaskConical,
  GitBranch,
  Layers,
  Settings,
} from "lucide-react";
import type { PageId } from "../../types/domain";

export function NavIcon({
  pageId,
  size = 18,
}: {
  pageId: PageId;
  size?: number;
}): ReactNode {
  switch (pageId) {
    case "overview":
      return <Activity size={size} />;
    case "materials":
      return <Layers size={size} />;
    case "decision":
      return <GitBranch size={size} />;
    case "plant3d":
      return <Boxes size={size} />;
    case "scenarios":
      return <FlaskConical size={size} />;
    case "literature":
      return <BookOpen size={size} />;
    case "settings":
      return <Settings size={size} />;
  }
}
