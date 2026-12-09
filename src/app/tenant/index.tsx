import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, View } from "react-native";
import { AppText } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { IconTile, type IconName } from "../../components/ui/IconTile";
import { Logo } from "../../components/ui/Logo";
import { Rise } from "../../components/ui/Rise";
import { Screen } from "../../components/ui/Screen";
import { api } from "../../lib/api";
import { colors } from "../../lib/colors";
import { formatMobile } from "../../lib/phone";
import { errorMessage } from "../../lib/forms";
import type { JoinRequest } from "../../lib/joinRequests";
import { useSession } from "../../lib/session";

/**
 * Tenant home. After sign-up the landlord still has to approve the join request,
 * so this shows where that stands (GET /v1/join-requests/mine, newest first).
 * The usage dashboard from the mockup goes here once a room is approved.
 */
export default function TenantHome() {
  const { me, signOut } = useSession();
  const requests = useQuery({
    queryKey: ["join-requests", "mine"],
    queryFn: () => api<JoinRequest[]>("/v1/join-requests/mine"),
    refetchInterval: (query) => (query.state.data?.[0]?.status === "PENDING" ? 30_000 : false),
  });

  const latest = requests.data?.[0];
  const firstName = me?.display_name.split(" ")[0] ?? "";

  return (
    <Screen
      hero={{
        topLeft: <Logo tone="light" showTile={false} subtitle="Tenant" />,
        eyebrow: "Hello",
        title: firstName,
      }}
      footer={<Button title="Sign out" variant="outline" icon="log-out" onPress={() => void signOut()} />}
    >
      <View>
        {requests.isPending ? (
          <ActivityIndicator color={colors.primary.DEFAULT} />
        ) : requests.isError ? (
          <StatusCard
            icon="alert-circle"
            tone="warm"
            title="Couldn't load your room"
            body={errorMessage(requests.error)}
            action={{ label: "Try again", onPress: () => void requests.refetch() }}
          />
        ) : !latest ? (
          <StatusCard
            icon="home"
            title="No room yet"
            body="Ask your landlord for your room's QR code to connect your submeter."
          />
        ) : latest.status === "PENDING" ? (
          <StatusCard
            icon="clock"
            tone="energy"
            title="Waiting for your landlord"
            body={`You asked to join ${latest.room_name} at ${latest.property_name}. You'll get an email when your landlord approves it.`}
            action={{ label: "Check again", onPress: () => void requests.refetch() }}
          />
        ) : latest.status === "APPROVED" ? (
          <StatusCard
            icon="check"
            tone="solid"
            title={`${latest.room_name} is connected`}
            body={`${latest.property_name}. Your usage, forecast, and bills will appear here.`}
          />
        ) : (
          <StatusCard
            icon="x"
            tone="warm"
            title="Request declined"
            body={`Your landlord declined the request for ${latest.room_name}. Check the room code with them and scan again.`}
          />
        )}
      </View>

      <Rise delay={220}>
        <Pressable
          onPress={() => router.push("/recovery-mobile")}
          accessibilityRole="button"
          className="mt-4 flex-row items-center gap-4 rounded-card border border-line bg-white p-4"
        >
          <IconTile icon="smartphone" tone={me?.mobile ? "tint" : "energy"} />
          <View className="flex-1">
            <AppText weight="bold" className="text-[15px] text-ink">
              {me?.mobile ? "Recovery mobile" : "Add a recovery mobile"}
            </AppText>
            <AppText className="text-sm text-muted">
              {me?.mobile ? formatMobile(me.mobile) : "Reset your password by text if you lose your email."}
            </AppText>
          </View>
        </Pressable>
      </Rise>
    </Screen>
  );
}

function StatusCard(props: {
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
        <Pressable onPress={props.action.onPress} accessibilityRole="button" hitSlop={8}>
          <AppText weight="bold" className="text-sm text-primary">
            {props.action.label}
          </AppText>
        </Pressable>
      ) : null}
      </View>
    </Rise>
  );
}
