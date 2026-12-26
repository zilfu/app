import type { ApiKey, Token } from "../types";
import { useApiKey } from "../use-cases/use-api-key";
import { AdditionalTokens } from "./additional-tokens";
import { ApiKeyCard } from "./api-key-card";
import { RestApiCard } from "./rest-api-card";
import { SdkCard } from "./sdk-card";

export interface ApiContentProps {
  apiKey: ApiKey | null;
  tokens: Token[];
  apiUrl: string;
}

/** The API key, how to use it, and any extra keys. */
export function ApiContent({ apiKey, tokens, apiUrl }: ApiContentProps) {
  const key = useApiKey(apiKey);

  return (
    <div className="flex flex-col gap-6">
      <ApiKeyCard apiKey={key} />

      <RestApiCard apiUrl={apiUrl} apiKey={key} />

      <SdkCard apiUrl={apiUrl} />

      <AdditionalTokens tokens={tokens} />

      <p className="text-xs text-muted-foreground">
        Rate limits, webhook events and the rest are documented at{" "}
        <a
          href="https://zilfu.app/docs/api-quickstart"
          target="_blank"
          rel="noreferrer"
          className="font-medium text-foreground underline underline-offset-4"
        >
          zilfu.app/docs
        </a>
        .
      </p>
    </div>
  );
}
