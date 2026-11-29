/**
 * IndexNow: tells Bing (and the other engines that share IndexNow: Yandex, Seznam, Naver, Yep) the moment a page is
 * new or changed, instead of waiting for their next crawl. Google does not take part; it keeps using the sitemap.
 *
 * The key is public by design: the protocol proves we own the site by serving it at /<key>.txt on our own host, so
 * it is safe in a public repo. Changing it means the engines must re-verify; there is no reason to.
 *
 * Submitting happens after every deploy (script/deploy.sh, step 8): it sends only sitemap pages that are new or whose
 * lastmod changed since the last submission, and keeps the list of what it sent on the server.
 */
export const INDEXNOW_KEY = "33e0661543bd5c8f41bb2a087677326e";

/** Where the key file is served, relative to the site root. */
export const INDEXNOW_KEY_PATH = `/${INDEXNOW_KEY}.txt`;
