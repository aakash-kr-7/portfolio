# Build status

Updated December 22, 2026 (version 3).

## Done and working

| Part | State |
| --- | --- |
| 3D system map: 22 parts, wires, custom shaders, hover names, click to the story | Done |
| Four journeys through the system (photo, chat message, V plan, account deletion), 21 steps, with real recordings | Done |
| 13 "wanted, got stuck, got it working" cards, each checked against the Asweare code | Done |
| Real admin console screenshot (sample data, labelled by the console itself) | Done |
| Real app recordings (the ones already public on asweare.app), lazy-loaded | Done |
| MENO as a short side project | Done |
| Reduced-motion and no-WebGL versions | Done |
| v2 phone stage, noise wall and MENO clock | Removed |

**Checked on the cloud machine** in headless Chrome at 1440x900 and 390x844, and with reduced motion: no script errors, journeys play in order, cards and reel render. Not checked on a real phone.

## Left to do

1. Real-phone pass: frame rate of the 3D scene on a mid-range Android, tap to open a tile.
2. Recordings for the journeys without one (account deletion, a chat between two phones) and a glass close-up.
3. Resume PDF, then turn the resume link on in `src/config.ts`.
4. Link the Asweare architecture repo once it's public, and the APK once there's a release.
5. Hosting and a custom domain.
6. Ideas in section 7 of the design notes.
