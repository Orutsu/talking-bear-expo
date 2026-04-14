import TalkingBear from "@/components/TalkingBear";
import { useVoiceRecorder } from "@/hooks/use-voice-recorder";
import { Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeScreen() {
  const { state } = useVoiceRecorder();

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <TalkingBear state={state} />
    </SafeAreaView>
  );
}
