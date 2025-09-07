"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-context"; // ✅ local auth
import { z } from "zod";

const FormSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
});

export default function LoginPage() {
  const { login } = useAuth(); // local login
  const router = useRouter();
  const { toast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = FormSchema.safeParse({ email, password });
    if (!result.success) {
      toast({ title: "Error", description: result.error.errors[0].message });
      return;
    }

    try {
      setLoading(true);
      // ✅ Use local login
      login("Local User", email);
      toast({ title: "Logged in", description: `Welcome ${email}` });
      router.push("/"); // redirect after login
    } catch (err) {
      console.error(err);
      toast({ title: "Error", description: "Failed to login" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center items-center h-screen">
      <form
        className="flex flex-col gap-4 w-full max-w-md p-6 border rounded-lg"
        onSubmit={handleSubmit}
      >
        <h1 className="text-2xl font-bold">Login</h1>
        <Input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </Button>
      </form>
    </div>
  );
}
