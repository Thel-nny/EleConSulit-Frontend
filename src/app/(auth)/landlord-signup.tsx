import { SignUpScreen } from "../../components/SignUpScreen";
import { useSession } from "../../lib/session";

/** Landlord sign-up: one step, no room code. POST /v1/auth/register-landlord. */
export default function LandlordSignUp() {
  const { registerLandlord } = useSession();

  return (
    <SignUpScreen
      onSubmit={registerLandlord}
      hero={{
        eyebrow: "For landlords",
        title: "Sign Up",
        subtitle: "Add your properties, pair submeters, and bill tenants fairly.",
      }}
    />
  );
}
