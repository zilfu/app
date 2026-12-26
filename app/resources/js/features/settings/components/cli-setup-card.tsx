import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@zilfu/design/card";
import { CopyBlock } from "./copy-block";

/** The CLI is not an MCP client, so it sits outside the picker above. */
export function CliSetupCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Command line</CardTitle>
        <CardDescription>
          The Zilfu CLI signs in through the browser too. It lists spaces, accounts, posts and
          analytics, and creates posts, media and slots.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <CopyBlock label="CLI" value="npx @zilfu/cli login --web" />
        <p className="text-xs text-muted-foreground">
          On a server without a browser?{" "}
          <a
            href="https://zilfu.app/docs/cli-getting-started"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-foreground underline underline-offset-4"
          >
            Sign in with your API key
          </a>
          .
        </p>
      </CardContent>
    </Card>
  );
}
