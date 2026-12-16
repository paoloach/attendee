import { findActiveBot, getBot, launchBot, leaveMeeting } from "./api.js";
import { findOpenMeeting } from "./meetings.js";
import { fillLanguages, loadSettings, localizePage, saveSettings } from "./settings.js";

const t = chrome.i18n.getMessage;
const $ = (id) => document.getElementById(id);
const POLL_INTERVAL_MS = 2000;
const FINISHED_STATES = ["post_processing", "ended", "fatal_error", "data_deleted"];

let settings;
let currentBot;
let pollTimer;

function show(section) {
  for (const id of ["setup", "launch", "status"]) $(id).hidden = id !== section;
  if (section !== "status") clearTimeout(pollTimer);
}

function showError(error) {
  $("error").textContent = error?.message ?? "";
  $("error").hidden = !error;
}

function showBot(bot) {
  currentBot = bot;
  const finished = FINISHED_STATES.includes(bot.state);
  $("botState").textContent = t(`state_${bot.state}`) || bot.state;
  $("botMeeting").textContent = bot.meeting_url;
  $("leaveButton").hidden = finished;
  $("leaveButton").disabled = bot.state === "leaving";
  $("againButton").hidden = !finished;
  show("status");

  clearTimeout(pollTimer);
  if (bot.state !== "ended" && bot.state !== "fatal_error") pollTimer = setTimeout(refreshBot, POLL_INTERVAL_MS);
}

async function refreshBot() {
  try {
    showBot(await getBot(settings, currentBot.id));
    showError(null);
  } catch (error) {
    showError(error);
    pollTimer = setTimeout(refreshBot, POLL_INTERVAL_MS);
  }
}

async function showLaunch() {
  const meeting = await findOpenMeeting();
  $("link").value = meeting?.link ?? "";
  if (!meeting) $("linkHint").textContent = t("hintNotFound");
  else if (meeting.remembered) $("linkHint").textContent = t("hintRemembered");
  else if (meeting.active) $("linkHint").textContent = t("hintActiveTab");
  else $("linkHint").textContent = t("hintOtherTab", meeting.tab.title || meeting.link);
  $("languageRow").hidden = settings.transcription !== "openrouter";
  show("launch");
  return meeting;
}

$("launch").addEventListener("submit", async (event) => {
  event.preventDefault();
  const link = $("link").value.trim();
  $("launchButton").disabled = true;
  showError(null);
  try {
    if (!$("languageRow").hidden) {
      settings.language = $("language").value;
      await saveSettings({ language: settings.language });
    }
    showBot((await findActiveBot(settings, link)) ?? (await launchBot(settings, link)));
  } catch (error) {
    showError(error);
  } finally {
    $("launchButton").disabled = false;
  }
});

$("leaveButton").addEventListener("click", async () => {
  clearTimeout(pollTimer);
  $("leaveButton").disabled = true;
  showError(null);
  try {
    showBot(await leaveMeeting(settings, currentBot.id));
  } catch (error) {
    $("leaveButton").disabled = false;
    showError(error);
  }
});

$("againButton").addEventListener("click", () => {
  showError(null);
  showLaunch();
});
$("setupButton").addEventListener("click", () => chrome.runtime.openOptionsPage());
$("openOptions").addEventListener("click", () => chrome.runtime.openOptionsPage());
$("openDashboard").addEventListener("click", () => chrome.tabs.create({ url: settings.serverUrl }));

localizePage();
settings = await loadSettings();
fillLanguages($("language"), settings.language);

if (!settings.apiKey) {
  show("setup");
} else {
  const meeting = await showLaunch();
  if (meeting) {
    try {
      const bot = await findActiveBot(settings, meeting.link);
      if (bot) showBot(bot);
    } catch (error) {
      showError(error);
    }
  }
}
