import type en from "../messages/en.json";

// Type-checks message keys against the English file.
declare module "next-intl" {
  interface AppConfig {
    Messages: typeof en;
  }
}
