import { Card, CardContent } from "@zilfu/design/card";
import type { BackofficePostSource } from "../types";
import { PostSourceBreakdown } from "./post-source-breakdown";

/** How the matching posts were created, and by how many people. */
export function PostSourcesCard({ sources }: { sources: BackofficePostSource[] }) {
  return (
    <section aria-label="Posts by how they were created">
      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <span className="eyebrow text-muted-foreground">Created with</span>
            <span className="text-xs text-muted-foreground">
              How people make their posts. Someone who uses two ways counts in both.
            </span>
          </div>
          <PostSourceBreakdown sources={sources} showUsers />
        </CardContent>
      </Card>
    </section>
  );
}
