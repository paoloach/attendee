import { meetingKey } from "./meetings.js";

const t = chrome.i18n.getMessage;

// Bots that are in a meeting, or on their way in or out
const ACTIVE_STATES = [
  "ready",
  "joining",
  "waiting_room",
  "joined_not_recording",
  "joined_recording",
  "joined_recording_paused",
  "joined_recording_permission_denied",
  "joining_breakout_room",
  "leaving_breakout_room",
  "leaving",
];

/** The server answers errors as {"error": "..."}, {"detail": "..."} or {"field": ["..."]}. */
function errorText(body) {
  if (typeof body === "string") return body;
  if (Array.isArray(body)) return body.map(errorText).join(" ");
  if (body && typeof body === "object") return Object.values(body).map(errorText).join(" ");
  return "";
}

async function request(settings, path, { method = "GET", body } = {}) {
  let response;
  try {
    response = await fetch(`${settings.serverUrl}/api/v1/${path}`, {
      method,
      credentials: "omit",
      headers: { Authorization: `Token ${settings.apiKey}`, ...(body && { "Content-Type": "application/json" }) },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error(t("errorUnreachable", settings.serverUrl));
  }
  if (response.status === 401 || response.status === 403) throw new Error(t("errorApiKey"));
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(errorText(data) || t("errorHttp", String(response.status)));
  if (data === null) throw new Error(t("errorNotAttendee", settings.serverUrl));
  return data;
}

export const checkConnection = (settings) => request(settings, "bots");

export const getBot = (settings, botId) => request(settings, `bots/${encodeURIComponent(botId)}`);

export const leaveMeeting = (settings, botId) => request(settings, `bots/${encodeURIComponent(botId)}/leave`, { method: "POST" });

/** The bot that is already in this meeting, however it was launched, or null. */
export async function findActiveBot(settings, link) {
  const key = meetingKey(link);
  if (!key) return null;
  const query = new URLSearchParams(ACTIVE_STATES.map((state) => ["states", state]));
  const { results } = await request(settings, `bots?${query}`);
  return results.find((bot) => meetingKey(bot.meeting_url) === key) ?? null;
}

export function launchBot(settings, link) {
  const body = { meeting_url: link, bot_name: settings.botName };
  if (settings.transcription === "none") {
    body.transcription_settings = { enabled: false };
  } else if (settings.transcription === "openrouter") {
    body.transcription_settings = {
      openrouter: { ...(settings.model && { model: settings.model }), ...(settings.language && { language: settings.language }) },
    };
  }
  return request(settings, "bots", { method: "POST", body });
}
