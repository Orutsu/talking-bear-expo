import { VoiceState, VoiceStateType } from "@/hooks/use-voice-recorder";
import { Fit, RiveView, useRive, useRiveFile } from "@rive-app/react-native";
import { useEffect } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";

type Props = {
  state: VoiceStateType;
};

export default function TalkingBear({ state }: Props) {
  const { riveFile } = useRiveFile(require("./avatar.riv"));
  const { riveViewRef, setHybridRef } = useRive();
  const { width, height } = useWindowDimensions();

  console.log("state", state);

  useEffect(() => {
    if (riveViewRef) {
      try {
        riveViewRef.setBooleanInputValue("Hear", false);
        riveViewRef.setBooleanInputValue("Talk", false);

        switch (state) {
          case VoiceState.Listening:
            riveViewRef.setBooleanInputValue("Hear", true);
            break;

          case VoiceState.Playing:
            riveViewRef.setBooleanInputValue("Hear", false);
            riveViewRef.setBooleanInputValue("Talk", true);
            break;

          case VoiceState.Idle:
          default:
            break;
        }
      } catch (err) {
        console.error("Rive error:", err);
      }
    }
  }, [riveViewRef, state]);

  return (
    <View style={styles.container}>
      {riveFile && (
        <RiveView
          hybridRef={setHybridRef}
          file={riveFile}
          style={{ width: width, height: height }}
          fit={Fit.FitWidth}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
