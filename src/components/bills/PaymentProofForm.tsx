import { useMutation } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Image, View } from "react-native";
import {
  CheckProofFile,
  ProofErrorMessage,
  SubmitPaymentProof,
  type Bill,
  type ProofFile,
} from "../../lib/TenantBills";
import { AppText } from "../ui/AppText";
import { Button } from "../ui/Button";

type Props = {
  bill: Bill;
  /** Called after a successful upload. */
  onSubmitted: () => void;
  /** Proof already sent: offer to add another. */
  again?: boolean;
};

/** Pick or take a payment photo and submit it; keeps the photo for retry on failure. */
export function PaymentProofForm({ bill, onSubmitted, again = false }: Props) {
  const [file, setFile] = useState<ProofFile | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const submit = useMutation({
    mutationFn: (picked: ProofFile) => SubmitPaymentProof(bill.id, picked),
    onSuccess: () => {
      setFile(null);
      onSubmitted();
    },
  });

  async function Pick(from: "library" | "camera") {
    setProblem(null);
    submit.reset();

    if (from === "camera") {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setProblem("Allow camera access in your phone's settings, or choose a screenshot instead.");
        return;
      }
    }

    const options: ImagePicker.ImagePickerOptions = { mediaTypes: "images", quality: 0.8 };
    const result =
      from === "camera"
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    const picked: ProofFile = {
      uri: asset.uri,
      mimeType: asset.mimeType,
      fileName: asset.fileName,
      fileSize: asset.fileSize,
    };
    const issue = CheckProofFile(picked);
    if (issue) {
      setProblem(issue);
      return;
    }
    setFile(picked);
  }

  return (
    <View className="gap-4 rounded-card border border-line bg-white p-4">
      <View className="gap-1">
        <AppText weight="bold" className="text-base text-ink">
          {again ? "Send another proof" : "Submit proof of payment"}
        </AppText>
        <AppText className="text-sm leading-5 text-muted">
          {again
            ? "Missed something? You can add another screenshot or photo to this bill."
            : "Paid already? Upload a screenshot of your GCash or bank transfer, or a photo of your cash receipt. Your landlord will check it and confirm."}
        </AppText>
      </View>

      {file ? (
        <Image
          source={{ uri: file.uri }}
          className="h-64 w-full rounded-field bg-tile"
          resizeMode="contain"
          accessibilityLabel="The payment photo you picked"
        />
      ) : null}

      {problem ? <AppText className="text-sm text-danger">{problem}</AppText> : null}
      {submit.isError ? (
        <AppText className="text-sm text-danger">
          {ProofErrorMessage(submit.error)} Nothing was saved. You can try again.
        </AppText>
      ) : null}

      {file ? (
        <View className="gap-3">
          <Button
            title={submit.isError ? "Try again" : "Submit proof"}
            icon="upload"
            loading={submit.isPending}
            onPress={() => submit.mutate(file)}
          />
          <Button
            title="Choose a different photo"
            variant="outline"
            disabled={submit.isPending}
            onPress={() => void Pick("library")}
          />
        </View>
      ) : (
        <View className="gap-3">
          <Button title="Choose a screenshot" icon="image" onPress={() => void Pick("library")} />
          <Button title="Take a photo" icon="camera" variant="outline" onPress={() => void Pick("camera")} />
        </View>
      )}
    </View>
  );
}
