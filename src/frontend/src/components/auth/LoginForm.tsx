// components/auth/LoginForm.tsx
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { useAuth } from "@/hooks/useAuth";

import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import Image from "next/image";
import { useRouter } from "next/navigation";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, Loader2 } from "lucide-react";

import bgImage from "@/assets/BG.svg";
import logo from "@/assets/logo.svg";

const formSchema = z.object({
  username: z.string().min(1, "Incorrect email or password. Please try again."),
  password: z.string().min(1, "Incorrect email or password. Please try again."),
});

export function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    setLoginError("");

    try {
      await login(values.username, values.password);
      router.push("/dashboard");
    } catch (error: any) {
      setLoginError("Incorrect email or password. Please try again.");

      form.setError("username", {
        message: "Incorrect email or password. Please try again.",
      });
      form.setError("password", {
        message: "Incorrect email or password. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen w-full overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0 z-0">
        <Image
          src={bgImage}
          alt="Construction Background"
          fill
          priority
          className="object-cover object-center"
          sizes="100vw"
          quality={100}
        />
      </div>

      {/* Logo/Title - outside the login box */}
      <div className="relative z-10 mb-8 2k:mb-10 3k:mb-12 4k:mb-16">
        <Image
          src={logo}
          alt="mos | BlockBuilder"
          className="w-80 h-auto 2k:w-72 3k:w-96 4k:w-[30rem]"
          priority
        />
      </div>

      {/* Login Box - Separate from title */}
      <div
        className="relative z-10 w-full max-w-md bg-black/80 rounded-lg shadow-lg mx-4
                  2k:max-w-lg
                  3k:max-w-xl
                  4k:max-w-2xl"
      >
        <div
          className="p-8 space-y-6
                    2k:p-10 2k:space-y-8
                    3k:p-12 3k:space-y-10
                    4k:p-14 4k:space-y-12"
        >
          <h2
            className="text-xl text-center text-white
              2k:text-2xl
              3k:text-3xl
              4k:text-4xl"
          >
            Sign in to BlockBuilder
          </h2>

          {/* Error message */}
          {loginError && (
            <div
              className="bg-red-900/20 border border-red-700 rounded-lg p-3
                        2k:p-4
                        3k:p-5
                        4k:p-6"
            >
              <p
                className="text-red-400 text-sm text-center
                        2k:text-base
                        3k:text-lg
                        4k:text-xl"
              >
                {loginError}
              </p>
            </div>
          )}

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-6 2k:space-y-8 3k:space-y-10 4k:space-y-12"
            >
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Input
                        placeholder="Username"
                        disabled={isLoading}
                        className="bg-gray-800/60 border-gray-700 text-white h-10
                              placeholder:text-gray-400/70
                                2k:text-lg 2k:h-12 2k:placeholder:text-lg
                                3k:text-xl 3k:h-14 3k:placeholder:text-xl
                                4k:text-2xl 4k:h-16 4k:placeholder:text-2xl"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage
                      className="text-red-400 
                                        2k:text-md 
                                        3k:text-lg 
                                        4k:text-xl"
                    />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <div className="relative">
                      <FormControl>
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="Password"
                          disabled={isLoading}
                          className="bg-gray-800/60 border-gray-700 text-white pr-10 h-10
                                placeholder:text-gray-400/70
                                  2k:text-lg 2k:h-12 2k:pr-12 2k:placeholder:text-lg
                                  3k:text-xl 3k:h-14 3k:pr-14 3k:placeholder:text-xl
                                  4k:text-2xl 4k:h-16 4k:pr-16 4k:placeholder:text-2xl"
                          {...field}
                        />
                      </FormControl>
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-200 disabled:opacity-50
                                2k:pr-4
                                3k:pr-5
                                4k:pr-6"
                      >
                        {showPassword ? (
                          <EyeOff
                            className="h-5 w-5
                                        2k:h-6 2k:w-6
                                        3k:h-7 3k:w-7
                                        4k:h-8 4k:w-8"
                          />
                        ) : (
                          <Eye
                            className="h-5 w-5
                                      2k:h-6 2k:w-6
                                      3k:h-7 3k:w-7
                                      4k:h-8 4k:w-8"
                          />
                        )}
                      </button>
                    </div>
                    <FormMessage
                      className="text-red-400 
                                        2k:text-md 
                                        3k:text-lg 
                                        4k:text-xl"
                    />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-white text-black hover:bg-gray-200 h-10 disabled:opacity-50
                        2k:text-lg 2k:h-12
                        3k:text-xl 3k:h-14
                        4k:text-2xl 4k:h-16"
              >
                {isLoading ? (
                  <>
                    <Loader2
                      className="w-4 h-4 mr-2 animate-spin
                                  2k:w-5 2k:h-5 2k:mr-3
                                  3k:w-6 3k:h-6 3k:mr-4
                                  4k:w-7 4k:h-7 4k:mr-5"
                    />
                    Signing in...
                  </>
                ) : (
                  "Login"
                )}
              </Button>
            </form>
          </Form>
        </div>
      </div>
    </div>
  );
}
