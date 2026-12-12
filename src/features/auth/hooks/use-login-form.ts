"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { loginSchema, LoginInput } from "../schemas/login.schema";
import { loginAction } from "../actions/auth.actions";
import { useAuthStore } from "../stores/use-auth-store";
import type { UserRole } from "@prisma-client";

export function useLoginForm() {
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
      rememberMe: false,
    },
  });

  const togglePasswordVisibility = () => {
    setShowPassword((prev) => !prev);
  };

  const onSubmit = async (values: LoginInput) => {
    setErrorMessage("");

    try {
      const result = await loginAction(values);

      if (!result.success) {
        setErrorMessage(result.error || "Gagal masuk ke sistem.");
        return;
      }

      if (result.user) {
        useAuthStore.getState().setUser({
          userId: result.user.id,
          username: result.user.username,
          fullName: result.user.fullName,
          role: result.user.role as UserRole,
        });
      }

      toast.success(`Selamat datang kembali, ${result.user?.fullName}!`);
      router.push("/dashboard");
      router.refresh();
    } catch {
      setErrorMessage("Terjadi kesalahan sistem saat memproses login. Silakan coba lagi.");
    }
  };

  return {
    form,
    showPassword,
    togglePasswordVisibility,
    errorMessage,
    onSubmit: form.handleSubmit(onSubmit),
    isSubmitting: form.formState.isSubmitting,
    errors: form.formState.errors,
    isMounted,
  };
}
