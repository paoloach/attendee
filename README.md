<div align="center">
<img src="static/images/logo_black_white.svg" width="300" alt="Attendee Logo">
</div>
<h2 align="center">Meeting bots made easy</h2>
<p align="center">
    <a href="https://docs.attendee.dev/">Documentation</a>
    ·
    <a href="https://attendee.dev/">Website</a>
    ·
    <a href="https://join.slack.com/t/attendee-community/shared_invite/zt-3l43ns8cl-G8YnMccWVTugMlloUtSf9g">Slack</a>
</p>


Attendee is an open source API for managing meeting bots on platforms like Zoom or Google Meet. Bring meeting transcripts and recordings into your product in days instead of months. 

See a [quick demo of the API](https://www.loom.com/embed/b738d02aabf84f489f0bfbadf71605e3?sid=ea605ea9-8961-4cc3-9ba9-10b7dbbb8034).

## Getting started

Sign up for free on our hosted instance [here](https://app.attendee.dev/accounts/signup/). 

Interested in using Attendee at your company? Schedule a call [here](https://calendly.com/d/cw6r-2n4-gcw/attendee-intro-meeting). By self-hosting Attendee you can reduce costs by 10x compared to closed source vendors.
 
## Self hosting

Attendee is designed for convenient self-hosting. It runs as a Django app in a single Docker image. The only external services needed are Postgres and Redis. Directions for running locally in development mode [here](#running-in-development-mode).

## Why use Attendee?

Meeting bots are powerful because they have access to the same audio and video streams as human users of meeting software. They power software like Gong or Otter.ai.

Building meeting bots is challenging across all platforms, though some have more support than others. Zoom provides a powerful [SDK](https://developers.zoom.us/docs/meeting-sdk/), but it is low-level and advanced features like per-participant audio streams are only available in the C++ variants of the SDK. Google Meet doesn't provide any support at all, so you need to run a full instance of Google Meet in Chrome.

Attendee abstracts away this complexity into a single developer friendly REST API that manages the state and media streams from these bots. If you're a developer building functionality that requires meeting bots, Attendee can save you months of work vs building from scratch.

## Calling the API

Join a meeting with a POST request to `/bots`:
```
curl -X POST https://app.attendee.dev/api/v1/bots \
-H 'Authorization: Token <YOUR_API_KEY>' \
-H 'Content-Type: application/json' \
-d '{"meeting_url": "https://us05web.zoom.us/j/84315220467?pwd=9M1SQg2Pu2l0cB078uz6AHeWelSK19.1", "bot_name": "My Bot"}'
```
Response:
```{"id":"bot_3hfP0PXEsNinIZmh","meeting_url":"https://us05web.zoom.us/j/4849920355?pwd=aTBpNz760UTEBwUT2mQFtdXbl3SS3i.1","state":"joining","transcription_state":"not_started"}```

The API will respond with an object that represents your bot's state in the meeting. 



Make a GET request to `/bots/<id>` to poll the bot:
```
curl -X GET https://app.attendee.dev/api/v1/bots/bot_3hfP0PXEsNinIZmh \
-H 'Authorization: Token <YOUR_API_KEY>' \
-H 'Content-Type: application/json'
```
Response: 
```{"id":"bot_3hfP0PXEsNinIZmh","meeting_url":"https://us05web.zoom.us/j/88669088234?pwd=AheaMumvS4qxh6UuDtSOYTpnQ1ZbAS.1","state":"ended","transcription_state":"complete"}```

When the endpoint returns a state of `ended`, it means the meeting has ended. When the `transcription_state` is `complete` it means the meeting recording has been transcribed.


Once the meeting has ended and the transcript is ready make a GET request to `/bots/<id>/transcript` to retrieve the meeting transcripts:
```
curl -X GET https://app.attendee.dev/api/v1/bots/bot_3hfP0PXEsNinIZmh/transcript \
-H 'Authorization: Token mpc67dedUlzEDXfNGZKyC30t6cA11TYh' \
-H 'Content-Type: application/json'
```
Response:
```
[{
"speaker_name":"Noah Duncan",
"speaker_uuid":"16778240","speaker_user_uuid":"AAB6E21A-6B36-EA95-58EC-5AF42CD48AF8",
"timestamp_ms":1079,"duration_ms":7710,
"transcription":"You can totally record this, buddy. You can totally record this. Go for it, man."
},...]
```
You can also query this endpoint while the meeting is happening to retrieve partial transcripts.

## Prerequisites

To call the API you need the following

1. Attendee API Key - These are created in the Attendee UI by creating an account in your Attendee instance, signing in and navigating to the 'API Keys' section in the sidebar.

2. Zoom OAuth Credentials - Needed to join Zoom meetings. These are the Zoom app client id and secret that uniquely identify your bot. Directions on obtaining them [here](#obtaining-zoom-oauth-credentials).

3. Deepgram API Key - Needed for transcribing Zoom meetings. You can sign up for an account [here](https://console.deepgram.com/signup), no credit card required and get 400 hours worth of free transcription.

The Zoom OAuth credentials and Deepgram API key are entered into the Attendee UI in the 'Settings' section in the sidebar.

## Missing feature?

We are rapidly adding features to Attendee. If the API is missing something you need, then open an issue in the repository or bring it up in the [Slack Community](https://join.slack.com/t/attendee-community/shared_invite/zt-3l43ns8cl-G8YnMccWVTugMlloUtSf9g). PRs are also welcome!

## Obtaining Zoom OAuth Credentials

- Navigate to [Zoom Marketplace](https://marketplace.zoom.us/) and register/log into your
developer account.
- Click the "Develop" button at the top-right, then click 'Build App' and choose "General App".
- Copy the Client ID and Client Secret from the 'App Credentials' section
- Go to the Embed tab on the left navigation bar under Features, then select the Meeting SDK toggle.

For more details, follow [this guide](https://developers.zoom.us/docs/meeting-sdk/developer-accounts/) or watch this [video](https://www.loom.com/embed/7cbd3eab1bc4438fb1badcb3787996d6?sid=825a92b5-51ca-447c-86c1-c45f5294ec9d).

## Running in development mode

- Build the Docker image: `docker compose -f dev.docker-compose.yaml build` (Takes about 5 minutes)
- Create local environment variables
  - **Linux/Mac**: `docker compose -f dev.docker-compose.yaml run --rm attendee-app-local python init_env.py > .env`
  - **Windows**: `docker compose -f dev.docker-compose.yaml run --rm attendee-app-local python init_env.py | Out-File -Encoding utf8 .env` 
- Edit the `.env` file and enter your AWS information.
- Start all the services: `docker compose -f dev.docker-compose.yaml up`
- After the services have started, run migrations in a separate terminal tab: `docker compose -f dev.docker-compose.yaml exec attendee-app-local python manage.py migrate`
- Goto localhost:8000 in your browser and create an account
- The confirmation link will be written to the server logs in the terminal where you ran `docker compose -f dev.docker-compose.yaml up`. Should look like `http://localhost:8000/accounts/confirm-email/<key>/`.
- Paste the link into your browser to confirm your account.
- You should now be able to log in, input your credentials and obtain an API key. API calls should be directed to http://localhost:8000 instead of https://app.attendee.dev.

## Running locally without Docker (Linux)

`scripts/attendee-local` runs Attendee directly on a Linux desktop instead of building the app's Docker image. Postgres and Redis still run in Docker. The Celery worker, the dashboard and a private audio server run as systemd user units (`attendee-*`), so they keep running after you close the terminal. It is meant for development and testing on one machine, and has been tested on Arch Linux with a KDE Wayland session.

### Prerequisites

Install these system packages. The names are Arch Linux's; other distributions have equivalents.

- `docker` and `docker-compose` (your user must be able to run `docker`)
- `google-chrome` (from the AUR)
- `pipewire`, `pipewire-pulse`, `wireplumber` and `libpulse` (for `pactl`)
- `xorg-server-xvfb`, `xorg-xauth` and `ffmpeg`
- `gstreamer`, `gst-plugins-base`, `gst-plugins-good`, `gst-plugins-bad` and `gst-libav`
- `uv`, `gcc`, `pkgconf`, `gobject-introspection`, `cairo`, `gnupg` and `curl`, used only by `setup`

`setup` lists any missing command together with the package that provides it.

### Setup and start

```bash
./scripts/attendee-local setup   # one time; run it again after requirements.txt changes
./scripts/attendee-local start
```

Optionally, link the script into your `PATH` (for example `ln -s "$PWD/scripts/attendee-local" ~/.local/bin/`) to use it from anywhere.

`setup` does the following:

- creates a Python 3.12 environment in `~/.local/share/attendee-local` and installs `requirements.txt` plus PyGObject;
- downloads the chromedriver that matches your Chrome;
- sets up the ALSA "pulse" plugin that ffmpeg uses to record the meeting audio. If `alsa-plugins` is not installed, `setup` extracts the plugin from Arch's package after checking its signature;
- creates `.env` if it doesn't exist. The new file has fresh secret keys, `STORAGE_PROTOCOL=local` (recordings are saved in `./media` instead of S3) and this machine's network addresses in `ALLOWED_HOSTS`.

`start` launches Postgres, Redis, the audio server, the worker and the dashboard, and applies the database migrations. Then:

- open http://localhost:8000 and create an account;
- the confirmation link is printed in the dashboard logs: `./scripts/attendee-local logs dashboard`.

### Commands

| Command | What it does |
|---|---|
| `attendee-local setup` | Prepare or update the local environment |
| `attendee-local start` | Start everything (parts that are already running are skipped) |
| `attendee-local stop` | Stop the worker, the dashboard and the audio server (`--all` also stops Postgres and Redis) |
| `attendee-local restart` | Stop, then start |
| `attendee-local status` | Show what is running and the dashboard's addresses |
| `attendee-local logs [worker\|dashboard]` | Follow the logs of the worker (default) or the dashboard |
| `attendee-local enable` | Start Attendee automatically at boot (or at login, see below) |
| `attendee-local disable` | Turn the automatic start off |
| `attendee-local update-chromedriver` | Download the chromedriver for the installed Chrome. `start` warns when Chrome has been updated and they no longer match. |

### Notes

- **Network access:** the dashboard listens on all interfaces (port 8000), so other computers on your local network can open it at `http://<this machine's IP>:8000`, provided the address is listed in `ALLOWED_HOSTS` in `.env`. It runs Django's development server with `DEBUG=True`, and with `STORAGE_PROTOCOL=local` recordings are served under `/media/` without authentication. Only use it on a network you trust.
- **Display:** the worker runs without `DISPLAY`/`WAYLAND_DISPLAY`, so each bot gets its own virtual Xvfb display. If the bot's Chrome opens on your desktop, its humanized mouse input does not reach Chrome on Wayland, and bots get stuck while joining.
- **Automatic start:** `enable` installs the systemd user unit `attendee-autostart.service`, which waits for Docker and then runs `attendee-local start`. It keeps the `ATTENDEE_*` variables that are set when you run it. User units start when you log in; to start at boot without logging in, run `loginctl enable-linger` once. Docker itself must start at boot (`sudo systemctl enable docker.service`). If the automatic start fails, see `journalctl --user -u attendee-autostart`.
- **Worker processes:** the worker runs 4 processes. Transcription tasks share the queue with the bots, so they need free processes while a bot is in a meeting.
- **Settings:** these environment variables change the defaults:

  | Variable | Default |
  |---|---|
  | `ATTENDEE_RUNTIME` | `~/.local/share/attendee-local` |
  | `ATTENDEE_PORT` | `8000` |
  | `ATTENDEE_BIND` | `0.0.0.0` (use `127.0.0.1` to allow this machine only) |
  | `ATTENDEE_WORKER_CONCURRENCY` | `4` |
  | `ATTENDEE_PYTHON_VERSION` | `3.12` |
  | `ATTENDEE_DIR` | the repository containing the script |

### Chrome extension

[`chrome-extension/`](chrome-extension/README.md) is a Chrome extension that sends the bot to the meeting open in the browser, from any computer that can reach the dashboard.


## Running in production

By default, Attendee launches bots as Celery tasks. This mode is convenient for local development and testing, but it is not suitable for production for two reasons:

- **Bots are killed on restart.** Whenever Celery containers are restarted (for example, on deploy or when scaling up/down), any bots running inside them are terminated mid-meeting.

- **Lack of isolation between bots.** Multiple bots running in the same Celery worker container share audio devices, so audio from separate meetings can bleed together. Additionally, any infrastructure issues with the Celery worker container will affect all bots running inside it.

The correct way to run Attendee in production is with Kubernetes, where each bot runs in its own isolated pod. Enable this by setting the environment variable:

```
LAUNCH_BOT_METHOD="kubernetes"
```

Our paid self-hosting plan includes official directions and support for running Attendee with Kubernetes. Interested in using Attendee at your company? Schedule a call [here](https://calendly.com/d/cw6r-2n4-gcw/attendee-intro-meeting).


## Contribute 

Attendee is open source. The best way to contribute is to open an issue or join the [Slack Community](https://join.slack.com/t/attendee-community/shared_invite/zt-3l43ns8cl-G8YnMccWVTugMlloUtSf9g) and let us know what you want to build.

See CONTRIBUTING.md for detailed instructions on how to contribute to Attendee.


## Roadmap

- [x] Join and leave Zoom meetings
- [x] Transcripts
- [x] API Reference
- [x] Audio input / output
- [x] Video input / output
- [x] Custom bot image 
- [x] Google Meet support
- [x] Speech support
- [x] Automatically leave meetings
- [x] Microsoft Teams support
- [x] Webhooks for state changes
- [x] Scheduled meetings
- [x] Audio input / output via websockets
- [x] Attendee-Managed Calendar Integration
- [x] [ZAK token](https://developers.zoom.us/docs/meeting-sdk/auth/#start-meetings-and-webinars-with-a-zoom-users-zak-token), [OnBehalf token](https://developers.zoom.us/blog/transition-to-obf-token-meetingsdk-apps/) and [Join token](https://developers.zoom.us/docs/api/meetings/#tag/in-meeting-features/get/meetings/{meetingId}/jointoken/local_recording) support
- [x] Stream video and audio from arbitrary website into meeting to support voice agents
- [x] Webex support
- [ ] ARM64 support

Have suggestions for the roadmap? Join the [Slack Community](https://join.slack.com/t/attendee-community/shared_invite/zt-3l43ns8cl-G8YnMccWVTugMlloUtSf9g) or open an issue.
