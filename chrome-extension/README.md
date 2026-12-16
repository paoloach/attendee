# Attendee Chrome extension

Sends the Attendee bot to the meeting that is open in the browser. The interface is in Italian or English, following Chrome's language.

## Install

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose this folder. On another computer, copy the folder there first. Keep it in place: Chrome loads the extension from it.
3. The settings page opens. Enter the server address (default `http://192.168.1.88:8000`) and an API key, created in the dashboard under **API Keys**. **Save and check the connection** tells you whether both work.
4. Optionally, pin the extension from Chrome's puzzle-piece menu.

After changing the extension's files, click its reload button in `chrome://extensions`.

## Use

Open the meeting, click the extension and then **Launch bot**. If a bot is already in that meeting, the popup shows its state and a button to make it leave, even if it was launched from the dashboard.

The meeting is taken from the active tab, or else from the last used tab that has one:

| Platform | What is recognized |
|---|---|
| Google Meet | The meeting's address |
| Microsoft Teams | The invitation link. Teams hides it once the call starts, so the extension remembers the last one opened in the tab. If you joined from the Teams calendar there is no link to remember: paste the invitation link. |
| Zoom | The invitation link or the web client's address. The server needs Zoom credentials. |

Any other link the server supports can be pasted in the popup.

## Notes

- The extension calls the REST API (`/api/v1/bots`) with the API key. The key is stored unencrypted in the Chrome profile, and with an `http://` address it travels unencrypted on the network: use it on a network you trust.
- Chrome asks for permission when you save a server address other than `192.168.1.88`. To change the default address, edit `serverUrl` in `settings.js` and `host_permissions` in `manifest.json`.
