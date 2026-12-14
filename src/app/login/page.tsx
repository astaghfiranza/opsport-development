import { LoginForm } from "@/components/auth/login-form";

export default function LoginPage() {
  const showDemo = process.env.NODE_ENV !== "production";
  return <LoginForm showDemo={showDemo} />;
}
