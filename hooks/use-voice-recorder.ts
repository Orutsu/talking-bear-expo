import { Audio } from "expo-av";
import { useEffect, useRef, useState } from "react";
import { Alert, Linking, Platform } from "react-native";

export const VoiceState = {
  Idle: "idle",
  Listening: "listening",
  Playing: "playing",
} as const;

export type VoiceStateType = (typeof VoiceState)[keyof typeof VoiceState];

export const useVoiceRecorder = () => {
  const [recordingState, setRecordingState] = useState<VoiceStateType>(
    VoiceState.Idle,
  );

  const recordingRef = useRef<Audio.Recording | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);

  const isRecordingRef = useRef(false);
  const isPlayingRef = useRef(false);

  const hasSpeechRef = useRef(false);

  const startTimeRef = useRef<number>(0);
  const speechStartTimeRef = useRef<number | null>(null);

  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cycleIdRef = useRef(0);
  const lastUpdateRef = useRef(0);

  const THRESHOLD = -45;
  const SILENCE_THRESHOLD = -65;
  const COMPENSATION_MS = 250;
  const PLAYBACK_RATE = 1.4;

  const clearSilenceTimer = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  };

  const clearPlayTimeout = () => {
    if (playTimeoutRef.current) {
      clearTimeout(playTimeoutRef.current);
      playTimeoutRef.current = null;
    }
  };

  const stopSound = async () => {
    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
      } catch {}
      soundRef.current = null;
    }
  };

  const ensurePermission = async () => {
    try {
      const current = await Audio.getPermissionsAsync();
      if (current.status === "granted") return true;

      const res = await Audio.requestPermissionsAsync();
      if (res.status === "granted") return true;

      Alert.alert(
        "Microphone permission needed",
        "Please enable microphone access in settings",
        [
          { text: "Cancel" },
          { text: "Open settings", onPress: () => Linking.openSettings() },
        ],
      );

      return false;
    } catch {
      return false;
    }
  };

  const startRecording = async () => {
    if (isRecordingRef.current || isPlayingRef.current) return;

    const hasPermission = await ensurePermission();
    if (!hasPermission) return;

    try {
      await stopSound();

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        {
          ...Audio.RecordingOptionsPresets.HIGH_QUALITY,
          isMeteringEnabled: true,
        },
        onStatusUpdate,
        100,
      );

      recordingRef.current = recording;
      isRecordingRef.current = true;

      startTimeRef.current = Date.now();
      hasSpeechRef.current = false;
      speechStartTimeRef.current = null;

      setRecordingState(VoiceState.Idle);
    } catch {
      setRecordingState(VoiceState.Idle);
    }
  };

  const stopRecording = async () => {
    const rec = recordingRef.current;
    if (!rec) return;

    clearSilenceTimer();
    clearPlayTimeout();

    try {
      await rec.stopAndUnloadAsync();
    } catch {}

    const uri = rec.getURI();

    recordingRef.current = null;
    isRecordingRef.current = false;

    if (!uri || !speechStartTimeRef.current) {
      await startRecording();
      return;
    }

    const rawOffset = speechStartTimeRef.current - startTimeRef.current;
    const offset = Math.max(rawOffset - COMPENSATION_MS, 0);

    const cycleId = ++cycleIdRef.current;

    setRecordingState(VoiceState.Playing);

    playTimeoutRef.current = setTimeout(() => {
      if (cycleIdRef.current !== cycleId) return;
      play(uri, offset, cycleId);
    }, 500);
  };

  const play = async (uri: string, offsetMs: number, cycleId: number) => {
    if (isPlayingRef.current) return;

    isPlayingRef.current = true;

    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });

      await stopSound();

      const { sound } = await Audio.Sound.createAsync({ uri });
      soundRef.current = sound;

      await sound.setPositionAsync(offsetMs);

      if (Platform.OS === "ios") {
        await sound.setRateAsync(
          PLAYBACK_RATE,
          true,
          Audio.PitchCorrectionQuality.High,
        );
      } else {
        await sound.setRateAsync(PLAYBACK_RATE, false);
      }

      sound.setOnPlaybackStatusUpdate((status) => {
        if (!status.isLoaded) return;

        if (status.didJustFinish) {
          if (cycleIdRef.current !== cycleId) return;

          isPlayingRef.current = false;
          setRecordingState(VoiceState.Idle);

          startRecording();
        }
      });

      await sound.playAsync();
    } catch {
      isPlayingRef.current = false;
      setRecordingState(VoiceState.Idle);
      startRecording();
    }
  };

  const onStatusUpdate = (status: any) => {
    if (!status?.metering) return;
    if (!isRecordingRef.current) return;
    if (isPlayingRef.current) return;

    const now = Date.now();
    if (now - lastUpdateRef.current < 100) return;
    lastUpdateRef.current = now;

    const metering = status.metering;

    if (metering > THRESHOLD) {
      if (!hasSpeechRef.current) {
        hasSpeechRef.current = true;
        speechStartTimeRef.current = Date.now();
      }

      setRecordingState((prev) =>
        prev === VoiceState.Listening ? prev : VoiceState.Listening,
      );

      clearSilenceTimer();
      return;
    }

    if (hasSpeechRef.current && metering < SILENCE_THRESHOLD) {
      if (!silenceTimerRef.current) {
        silenceTimerRef.current = setTimeout(() => {
          silenceTimerRef.current = null;
          stopRecording();
        }, 1000);
      }
    }
  };

  const cleanup = async () => {
    try {
      clearSilenceTimer();
      clearPlayTimeout();

      if (recordingRef.current) {
        await recordingRef.current.stopAndUnloadAsync();
      }

      await stopSound();
    } catch {}
  };

  useEffect(() => {
    startRecording();

    return () => {
      cleanup();
    };
  }, []);

  return { state: recordingState };
};