# RelayTV Tizen playback prototype

Independent Tizen proof of concept in the RelayTV fork. Nothing in the Android
app is changed. The target device is a Samsung DU7100 with Tizen 9.0.

## Run on the TV

1. Install Tizen Studio, the Samsung TV Extension, and Samsung Certificate
   Extension on a computer on the same network as the TV.
2. Enable Developer Mode on the TV and enter the computer's LAN IP. Restart
   the TV, connect it in Device Manager and create a Samsung TV signing profile
   for the target device. Keep keys and device ID out of Git.
3. Import this directory as a Tizen Web app. Build and sign the package, then
   run it on the connected TV from Tizen Studio. No root is needed.
4. Confirm the screen says Samsung AVPlay. Press OK to play the public Apple
   HLS sample; confirm picture and sound. Test Up/Down, OK, and Back. Press
   Back again when stopped to exit. Try stopping during startup and replaying.

## Run and test elsewhere

Serve this directory over localhost, for example with
`python -m http.server 8765 --bind 127.0.0.1`. Browser preview only plays
where native HLS is supported. The Tizen-only script is expected not to load
in a normal browser. Run `node --test test/player.test.cjs` for simulated
AVPlay, browser and remote behavior. Those tests do not prove playback on the TV.

No playlists, provider credentials, server dependency, guide, or catch-up in
this first milestone. Android builds are unaffected. AVPlay documentation:
https://developer.samsung.com/smarttv/develop/guides/multimedia/media-playback/using-avplay.html
