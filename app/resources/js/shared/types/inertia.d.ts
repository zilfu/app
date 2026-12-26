import type {
  FlashMessage,
  Quota,
  SidebarAccount,
  Space,
  PlatformIncident,
  PlanInfo,
  User,
} from "./index";

declare module "@inertiajs/core" {
  export interface InertiaConfig {
    sharedPageProps: {
      auth: {
        user: User | null;
        spaces: Space[];
        /** The organizations whose plan no longer covers this user. */
        paused_organizations: Array<{
          id: number;
          name: string;
          spaces: Array<Pick<Space, "id" | "name">>;
        }>;
      };
      flash: {
        new_token: string | null;
        new_space_id: number | null;
        oauth_success: FlashMessage | null;
        oauth_error: FlashMessage | null;
        success: string | null;
        error: string | null;
        new_webhook_secret: string | null;
      };
      /** Whether this server has no plans and no billing. */
      self_hosted: boolean;
      impersonating: boolean;
      /** The free trial that a new owner still has to start. */
      trial_offer: { days: number; plan: PlanInfo } | null;
      /** The plan picker, which an owner without a plan can't close. */
      plan_picker: {
        required: boolean;
        trial_ended: boolean;
        plans: PlanInfo[];
        stripe_key: string;
      } | null;
      /** Whether the product tour still has to run. */
      product_tour: boolean;
      /** Whether to show the developer menu, in local development. */
      dev_tools: boolean;
      current_space_id: number | null;
      /** The organization of the current space. */
      organization: {
        id: number;
        name: string;
        logo_url: string | null;
        /** The team, starting with the owner. Every member can see these names. */
        people: { id: number; name: string }[];
        space_count: number;
      } | null;
      /** The accounts of the current space, for the sidebar. */
      sidebar_accounts: SidebarAccount[];
      /** The accounts that need attention, by id. */
      account_alerts: {
        /** The ids of the disconnected accounts. */
        disconnected: string[];
        /** "accountId:capability" for each feature that was lost. */
        degraded: string[];
      };
      /** The confirmed incidents of the platforms this space uses. */
      platform_incidents: PlatformIncident[];
      failed_posts: boolean;
      /** The feature flags of the user. */
      features: { assistant: boolean };
      /** The assistants the user has connected, last used first. */
      connected_assistants: string[];
      /** The number of posts that wait for approval. */
      approval_waiting: number;
      /** The number of conversations that need a reply. */
      inbox_unanswered: number;
      /** The platforms whose OAuth keys are set. */
      connect_socials: string[];
      media: {
        transform: boolean;
        host: string | null;
        limits: import("@/shared/lib/media-limits").MediaLimits;
      };
      quota: Quota | null;
    };
  }
}
