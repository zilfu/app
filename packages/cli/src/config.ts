import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/** The stored settings, written by `zilfu login`. */
export interface CliConfig {
  token?: string;
  baseUrl?: string;
}

/** Get the config folder, following XDG, or `%APPDATA%` on Windows. */
function configDir(): string {
  if (process.platform === "win32") {
    const appData = process.env.APPDATA ?? join(homedir(), "AppData", "Roaming");

    return join(appData, "zilfu");
  }

  const base = process.env.XDG_CONFIG_HOME ?? join(homedir(), ".config");

  return join(base, "zilfu");
}

export function configPath(): string {
  return join(configDir(), "config.json");
}

export function readConfig(): CliConfig {
  try {
    const parsed: unknown = JSON.parse(readFileSync(configPath(), "utf8"));

    if (parsed && typeof parsed === "object") {
      return parsed as CliConfig;
    }
  } catch {
    // Use the defaults without a readable config.
  }

  return {};
}

/** Write the config file, readable only by its owner. */
export function writeConfig(config: CliConfig): string {
  mkdirSync(configDir(), { recursive: true });
  const path = configPath();

  writeFileSync(path, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
  chmodSync(path, 0o600);

  return path;
}

/** Delete the config file. Returns whether there was one. */
export function clearConfig(): boolean {
  const path = configPath();

  if (existsSync(path)) {
    rmSync(path);

    return true;
  }

  return false;
}
