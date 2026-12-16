import { useQuery } from "@tanstack/react-query";
import { ActivityIndicator, Pressable, View } from "react-native";
import { api } from "../../lib/api";
import { colors } from "../../lib/colors";
import { errorMessage } from "../../lib/forms";
import type { JoinRequest } from "../../lib/joinRequests";
import { AppText } from "../ui/AppText";
import { IconTile, type IconName } from "../ui/IconTile";
import { Rise } from "../ui/Rise";

/** Home before the tenant has a room: where their join request stands. */
export function JoinStatus({ onJoined }: { onJoined: () => void }) {
  const requests = useQuery({
    queryKey: ["join-requests", "mine"],
    queryFn: () => api<JoinRequest[]>("/v1/join-requests/mine"),
    refetchInterval: (query) => (query.state.data?.[0]?.status === "PENDING" ? 30_000 : false),
  });
  const latest = requests.data?.[0];

  if (requests.isPending) return <ActivityIndicator color={colors.primary.DEFAULT} />;
  if (requests.isError) {
    return (
      <StatusCard
        icon="alert-circle"
        tone="warm"
        title="Couldn't load your room"
        body={errorMessage(requests.error)}
        action={{ label: "Try again", onPress: () => void requests.refetch() }}
      />
    );
  }
  if (!latest) {
    return (
      <StatusCard icon="home" title="No room yet" body="Ask your landlord for your room's QR code to connect your submeter." />
    );
  }
  if (latest.status === "PENDING") {
    return (
      <StatusCard
        icon="clock"
        tone="energy"
        title="Waiting for your landlord"
        body={`You asked to join ${latest.room_name} at ${latest.property_name}. You'll get an email when your landlord approves it.`}
        action={{ label: "Check again", onPress: () => void requests.refetch() }}
      />
    );
  }
  if (latest.status === "APPROVED") {
    // Approved, but the room isn't in /v1/units yet (e.g. the tenancy starts later).
    return (
      <StatusCard
        icon="check"
        tone="solid"
        title={`${latest.room_name} is connected`}
        body={`${latest.property_name}. Your usage, estimate, and bills will appear here.`}
        action={{ label: "Refresh", onPress: onJoined }}
      />
    );
  }
  return (
    <StatusCard
      icon="x"
      tone="warm"
      title="Request declined"
      body={`Your landlord declined the request for ${latest.room_name}. Check the room code with them and scan again.`}
    />
  );
}

export function StatusCard(props: {
  icon: IconName;
  tone?: "tint" | "energy" | "solid" | "warm";
  title: string;
  body: string;
  action?: { label: string; onPress: () => void };
}) {
  return (
    <Rise delay={120}>
      <View className="gap-3 rounded-card border border-line bg-white p-5">
        <IconTile icon={props.icon} tone={props.tone ?? "tint"} />
        <AppText weight="bold" className="text-lg text-ink">
          {props.title}
        </AppText>
        <AppText className="text-[15px] leading-[22px] text-muted">{props.body}</AppText>
        {props.action ? (
          <Pressable onPress={props.action.onPress} accessibilityRole="button" hitSlop={8} className="min-h-11 justify-center">
            <AppText weight="bold" className="text-sm text-primary">
              {props.action.label}
            </AppText>
          </Pressable>
        ) : null}
      </View>
    </Rise>
  );
}
