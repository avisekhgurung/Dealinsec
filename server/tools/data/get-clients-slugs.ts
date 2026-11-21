/**
 * The one place that turns a service slug into its "how to get clients" blog guide: the URL slug and the phrase used
 * when another page links to it. server/blog-posts-get-clients.ts builds the posts from this, and the cold-email and
 * quotation pages link to them through it, so the two can never disagree.
 */
import { GET_CLIENTS_SPECS } from "./get-clients";

/** service slug -> [the person, with "a"/"an", as it reads in a sentence; the same in URL form] */
const PERSON: Record<string, [string, string]> = {
  "graphic-designers": ["a graphic designer", "a-graphic-designer"],
  "video-editors": ["a video editor", "a-video-editor"],
  "content-writers": ["a content writer", "a-content-writer"],
  copywriters: ["a copywriter", "a-copywriter"],
  "social-media-managers": ["a social media manager", "a-social-media-manager"],
  "ui-ux-designers": ["a UI/UX designer", "a-ui-ux-designer"],
  "app-developers": ["an app developer", "an-app-developer"],
  photographers: ["a photographer", "a-photographer"],
  bookkeepers: ["a bookkeeper", "a-bookkeeper"],
  "virtual-assistants": ["a virtual assistant", "a-virtual-assistant"],
  translators: ["a translator", "a-translator"],
  "ppc-specialists": ["a PPC specialist", "a-ppc-specialist"],
  "email-marketers": ["an email marketer", "an-email-marketer"],
  "branding-agencies": ["a branding agency", "a-branding-agency"],
  "it-support": ["an IT support provider", "an-it-support-provider"],
};

export interface GuideRef {
  /** Blog slug, e.g. "how-to-get-clients-as-a-graphic-designer". */
  slug: string;
  /** Link text, e.g. "How to get clients as a graphic designer". */
  label: string;
}

export function getClientsGuide(serviceSlug: string): GuideRef | undefined {
  const person = PERSON[serviceSlug];
  if (!person || !GET_CLIENTS_SPECS.some((s) => s.slug === serviceSlug)) return undefined;
  return { slug: `how-to-get-clients-as-${person[1]}`, label: `How to get clients as ${person[0]}` };
}

/** Every service slug that has a person phrase (the test checks it covers GET_CLIENTS_SPECS exactly). */
export const GUIDE_PERSON_SLUGS = Object.keys(PERSON);
