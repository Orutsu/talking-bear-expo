# 📱 Talking Bear

## Overview

This is a voice interaction screen built with **Expo React Native + Rive animation**, inspired by Talking Tom behavior.

The app automatically listens to user speech, records it, and plays it back with a modified pitch after silence detection.

---

## 🧠 How it works

- App starts in idle state
- When user starts speaking → app enters listening mode
- Voice activity is detected using microphone metering (no external APIs)
- Recording continues while speech is detected
- After ~1 second of silence → recording stops automatically
- Recorded audio is played back with increased playback rate (pitch effect)
- After playback → app returns to idle state and repeats the cycle

---

## ⚙️ Key decisions

### 1. Voice Activity Detection (VAD)
I used raw audio metering instead of external speech-to-text services to keep the solution fully offline and low-latency.

Threshold-based detection with silence debounce (1s) ensures stable segmentation of speech without cutting words.

---

### 2. State management
I implemented a simple state machine:

- `idle`
- `listening`
- `playing`

This state drives both audio logic and Rive animation inputs.

---

### 3. Audio handling
I used `expo-av` for both recording and playback.

To simulate “Talking Tom” style voice:
- playback speed is increased using `setRateAsync`
- slight offset correction is applied to remove silence before speech

---

### 4. Race condition protection
Since recording and playback overlap in async flows, I used refs as guards (`isRecording`, `isPlaying`) to prevent overlapping states and duplicated audio cycles.

---

### 5. Animation sync
Rive animation is controlled via boolean inputs:
- `Hear` → active during listening
- `Talk` → active during playback

---

## ⚠️ Known limitations

Due to time constraints and native dependency issues with iOS build (Swift/Xcode + Rive runtime mismatch), the iOS simulator was not fully tested.

However, core logic (VAD, recording flow, playback cycle, state transitions) was verified and works as expected in runtime environment.

---

## 🚀 How to run

### 1. Install dependencies
```bash
npm install
```

### 2. Start Expo project
```bash
npx expo start
```

### 3. Run on iOS (if environment is ready)
```bash
npx expo run:ios
```

### 4. Run on Android
```bash
npx expo run:android
```

---

## 🧠 Summary

The goal was to build a fully automatic voice-driven interaction loop without any UI controls.

The system is fully event-driven and works as a continuous cycle:
**speech → record → silence → playback → idle**

