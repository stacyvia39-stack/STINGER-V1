VIBE ARENA ONLINE — MULTIPLAYER BUILD
=====================================

WHAT THIS BUILD DOES
- Host creates a 6-character room code.
- Friends open the same website on their own phones and enter that code.
- Up to 12 people can join a room.
- Host chooses one of four games and starts the round.
- Votes and player status update live through WebSockets.
- Host advances through up to 10 rounds.
- No accounts, passwords, payment, or personal data profile needed.

IMPORTANT LIMITATIONS
- This uses in-memory rooms. If the server restarts or the free host sleeps/redeploys,
  active rooms end and players must create a new room.
- This is a web app/PWA, not a native APK.
- Room names and game votes are transient and are not intended to be private.
- Keep names friendly; do not enter sensitive personal information.
- It is a free-tier prototype. Hosting provider terms/availability may change.

DEPLOYMENT (ONE-TIME SETUP)
1. Create a GitHub account if you do not already have one.
2. Create a new GitHub repository named vibe-arena.
3. Upload all files and folders from this project ZIP to the repository. Keep the
   "public" folder and its contents in place.
4. On Render, sign in with GitHub and choose New > Web Service.
5. Select your vibe-arena repository.
6. Render should detect render.yaml. If it asks, use:
      Build command: npm install
      Start command: npm start
      Runtime: Node
7. Deploy. Wait until Render shows the service as Live.
8. Open the provided https://...onrender.com address on your phone.
9. In Chrome menu, choose Install app / Add to Home screen.
10. Share the website address with friends. Host taps Create a room; friends tap
    Join with code and enter the six-character room code.

ON IPHONE
Open the HTTPS site in Safari, tap Share, then Add to Home Screen.

TEST
Open the website on two different phones (or one phone and another browser).
Create a room on one, join with the code on the other, and start a game.

FILES
server.js                 Express + Socket.IO room server
public/index.html         App screens
public/app.js             Multiplayer browser client
public/style.css          Responsive visual design
public/manifest.webmanifest PWA install metadata
public/sw.js              Basic offline shell cache
public/icon.svg           App icon
package.json              Node dependencies and start command
render.yaml               Render deployment blueprint

This project is prepared, but it cannot be published under your account automatically:
you must connect your own GitHub/hosting account and press Deploy. Never share your
account password or private keys in chat.
