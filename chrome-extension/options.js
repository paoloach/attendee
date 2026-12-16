import { checkConnection } from "./api.js";
import { fillLanguages, loadSettings, localizePage, saveSettings, serverPermission } from "./settings.js";

const t = chrome.i18n.getMessage;
const $ = (id) => document.getElementById(id);
const TEXT_FIELDS = ["serverUrl", "apiKey", "botName", "transcription", "model"];

function showResult(text, className) {
  $("result").textContent = text;
  $("result").className = className;
}

function updateOpenrouterOptions() {
  $("openrouterOptions").hidden = $("transcription").value !== "openrouter";
}

$("transcription").addEventListener("change", updateOpenrouterOptions);

$("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const settings = { language: $("language").value };
  for (const id of TEXT_FIELDS) settings[id] = $(id).value.trim();
  settings.serverUrl = new URL(settings.serverUrl).origin;

  $("saveButton").disabled = true;
  showResult("", "");
  try {
    // Must come first: Chrome only shows the permission request in direct response to the click
    if (!(await chrome.permissions.request(serverPermission(settings.serverUrl)))) throw new Error(t("errorPermission"));
    await saveSettings(settings);
    $("serverUrl").value = settings.serverUrl;
    await checkConnection(settings);
    showResult(t("saved"), "success");
  } catch (error) {
    showResult(error.message, "error");
  } finally {
    $("saveButton").disabled = false;
  }
});

localizePage();
const settings = await loadSettings();
for (const id of TEXT_FIELDS) $(id).value = settings[id];
fillLanguages($("language"), settings.language);
updateOpenrouterOptions();
