import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { useAuthStore } from "@/stores/authStore";
import AuthField from "./AuthField";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});
type Values = z.infer<typeof schema>;

export default function LoginForm() {
  const login = useAuthStore((s) => s.login);
  const {
    control, handleSubmit, setError,
    formState: { isSubmitting, errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (v: Values) => {
    try {
      await login(v.email, v.password);
    } catch (e) {
      setError("root", { message: e instanceof Error ? e.message : "Something went wrong" });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <FieldGroup>
        <AuthField control={control} name="email" label="Email" type="email" autoComplete="email" />
        <AuthField control={control} name="password" label="Password" type="password" autoComplete="current-password" />
        {errors.root && <FieldError errors={[errors.root]} />}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Signing in…" : "Sign in"}
        </Button>
      </FieldGroup>
    </form>
  );
}