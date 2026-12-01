
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { useAuthStore } from "@/stores/authStore";
import AuthField from "./AuthField";

const schema = z.object({
  email: z.email("Enter a valid email"),
  username: z
    .string()
    .trim()
    .min(3, "At least 3 characters")
    .max(30, "At most 30 characters"),
  password: z
    .string()
    .min(8, "At least 8 characters")
    .refine(
      (v) => new TextEncoder().encode(v).length <= 72,
      "Too long (72 bytes max)",
    ),
});
type Values = z.infer<typeof schema>;

export default function RegisterForm() {
  const register = useAuthStore((s) => s.register);
  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting, errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", username: "", password: "" },
  });

  const onSubmit = async (v: Values) => {
    try {
      await register(v.email, v.username, v.password);
    } catch (e) {
      setError("root", {
        message: e instanceof Error ? e.message : "Something went wrong",
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <FieldGroup>
        <AuthField
          control={control}
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
        />
        <AuthField
          control={control}
          name="username"
          label="Username"
          autoComplete="username"
        />
        <AuthField
          control={control}
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
        />
        {errors.root && <FieldError errors={[errors.root]} />}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating account…" : "Create account"}
        </Button>
      </FieldGroup>
    </form>
  );
}