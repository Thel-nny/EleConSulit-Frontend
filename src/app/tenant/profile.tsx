import { router } from "expo-router";
import { Pressable, View } from "react-native";
import { RoomCard } from "../../components/dashboard/InfoCards";
import { AppText } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { IconTile } from "../../components/ui/IconTile";
import { Rise } from "../../components/ui/Rise";
import { Screen } from "../../components/ui/Screen";
import { formatMobile } from "../../lib/phone";
import { useSession } from "../../lib/session";
import { useTenantHome } from "../../lib/useTenantHome";

/** Profile tab: who is signed in, their room, recovery mobile, and sign out. (Editing is CAP-115.) */
export default function TenantProfile() {
  const { me, signOut } = useSession();
  const { unit } = useTenantHome();

  return (
    <Screen
      hero={{ eyebrow: "Profile", title: me?.display_name ?? "", subtitle: me?.email }}
      footer={<Button title="Sign out" variant="outline" icon="log-out" onPress={() => void signOut()} />}
    >
      <View className="gap-3">
        {unit ? (
          <Rise delay={60}>
            <RoomCard unit={unit} />
          </Rise>
        ) : null}
        <Rise delay={120}>
          <Pressable
            onPress={() => router.push("/recovery-mobile")}
            accessibilityRole="button"
            className="flex-row items-center gap-4 rounded-card border border-line bg-white p-4 active:bg-primary-tint"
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
      </View>
    </Screen>
  );
}
