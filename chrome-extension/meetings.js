// Recognizes meeting links. The server does the real validation and normalization (bots/meeting_url_utils.py):
// here we only need to know whether a tab shows a meeting, and whether two links are the same meeting.

export const MEETING_TAB_PATTERNS = [
  "https://meet.google.com/*",
  "https://teams.microsoft.com/*",
  "https://teams.cloud.microsoft/*",
  "https://teams.live.com/*",
  "https://*.zoom.us/*",
  "https://*.zoom.com/*",
];

const TEAMS_LINK_HOSTS = ["teams.microsoft.com", "teams.live.com"];
// Teams can move a call here, but the server does not accept links on this host
const TEAMS_HOSTS = [...TEAMS_LINK_HOSTS, "teams.cloud.microsoft"];

function toUrl(text) {
  try {
    const url = new URL(text.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

/** The platform a link belongs to ("meet", "teams", "zoom"), or null. */
export function platformOf(text) {
  const host = toUrl(text ?? "")?.hostname;
  if (!host) return null;
  if (host === "meet.google.com") return "meet";
  if (TEAMS_HOSTS.includes(host)) return "teams";
  if (/(^|\.)zoom\.(us|com)$/.test(host)) return "zoom";
  return null;
}

function decodeRepeatedly(text) {
  // Teams nests encoded links inside other links
  const versions = [text];
  for (let i = 0; i < 3; i++) {
    try {
      versions.push(decodeURIComponent(versions.at(-1)));
    } catch {
      break;
    }
  }
  return versions;
}

function teamsMeetingId(url) {
  if (!TEAMS_LINK_HOSTS.includes(url.hostname)) return null;
  const coords = url.pathname.startsWith("/light-meetings/") && url.searchParams.get("coords");
  if (coords) {
    try {
      return JSON.parse(atob(coords)).conversationId ?? null;
    } catch {
      return null;
    }
  }
  for (const text of decodeRepeatedly(url.href)) {
    const match = text.match(/\/l\/meetup-join\/([^/?]+@[^/?]+)\/[^?]+\?context=.*"Tid"/) ?? text.match(/\/meet\/([^/?&]+)\?p=[^&\s]/);
    if (match) return match[1];
  }
  return null;
}

/**
 * A key that identifies the meeting of a link, whatever the form of the link.
 * Returns null when the link does not say which meeting it is (for example Teams' in-call page).
 */
export function meetingKey(text) {
  const platform = platformOf(text);
  if (!platform) return null;
  const url = toUrl(text);
  let id = null;
  if (platform === "meet") {
    id = url.pathname.match(/^\/(?:meet\/)?([a-z]{3}-[a-z]{4}-[a-z]{3})\/?$/i)?.[1].toLowerCase();
  } else if (platform === "zoom") {
    id = url.pathname.match(/\/(\d{9,12})(?:\/|$)/)?.[1];
  } else {
    id = teamsMeetingId(url);
  }
  return id ? `${platform}:${id}` : null;
}

/** Zoom's in-call page has no passcode, so a link that has one is worth more than the current address. */
export function hasZoomPasscode(text) {
  return platformOf(text) === "zoom" && toUrl(text).searchParams.has("pwd");
}

const storageKey = (tabId) => `meetingLink:${tabId}`;

/** Remembers the meeting link opened in a tab, because Teams and Zoom replace it once the call starts. */
export async function rememberTabLink(tabId, link) {
  const key = meetingKey(link);
  if (!key) return;
  const previous = await recallTabLink(tabId);
  if (previous && meetingKey(previous) === key && hasZoomPasscode(previous) && !hasZoomPasscode(link)) return;
  await chrome.storage.session.set({ [storageKey(tabId)]: link });
}

export async function recallTabLink(tabId) {
  return (await chrome.storage.session.get(storageKey(tabId)))[storageKey(tabId)] ?? null;
}

export async function forgetTabLink(tabId) {
  await chrome.storage.session.remove(storageKey(tabId));
}

async function meetingInTab(tab) {
  if (!tab?.url) return null;
  const platform = platformOf(tab.url);
  if (!platform) return null;
  const key = meetingKey(tab.url);
  const remembered = await recallTabLink(tab.id);
  if (key) {
    const better = remembered && meetingKey(remembered) === key && hasZoomPasscode(remembered);
    return { link: better ? remembered : tab.url, tab, remembered: false };
  }
  if (remembered && platformOf(remembered) === platform) return { link: remembered, tab, remembered: true };
  return null;
}

/** The meeting open in the browser: the active tab first, then the other tabs starting from the last one used. */
export async function findOpenMeeting() {
  const [active] = await chrome.tabs.query({ active: true, currentWindow: true });
  const inActiveTab = await meetingInTab(active);
  if (inActiveTab) return { ...inActiveTab, active: true };

  const tabs = await chrome.tabs.query({ url: MEETING_TAB_PATTERNS });
  tabs.sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0));
  for (const tab of tabs) {
    const meeting = await meetingInTab(tab);
    if (meeting) return { ...meeting, active: false };
  }
  return null;
}
