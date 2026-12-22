import { colors } from "./colors";
import { fonts } from "./fonts";

/** Shared look for the role tab bars (green active tab, cream screens, green header). */
export const tabScreenOptions = {
  tabBarActiveTintColor: colors.primary.DEFAULT,
  tabBarInactiveTintColor: colors.faint,
  tabBarLabelStyle: { fontFamily: fonts.semibold },
  tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.line },
  headerStyle: { backgroundColor: colors.primary.DEFAULT },
  headerTintColor: colors.white,
  headerTitleStyle: { fontFamily: fonts.bold },
  sceneStyle: { backgroundColor: colors.surface },
};
