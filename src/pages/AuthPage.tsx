import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { FcGoogle } from "react-icons/fc"; // Google icon

const AuthPage = () => {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { toast } = useToast();
  const navigate = useNavigate();

  const resetForm = () => {
    setName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setError(null);
    setLoading(false);
  };

  const validatePassword = (pass: string) => {
    const regex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?#&])[A-Za-z\d@$!%*?#&]{8,}$/;
    return regex.test(pass);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (mode === "signup") {
      if (!validatePassword(password)) {
        setError(
          "Password must be at least 8 characters and include an uppercase, lowercase, number, and special character."
        );
        setLoading(false);
        return;
      }

      if (password !== confirmPassword) {
        setError("Passwords don’t match");
        setLoading(false);
        return;
      }

      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            full_name: name, // store name in metadata
          },
        },
      });

      if (error) {
        setError(error.message);
      } else {
        toast({
          title: "Confirmation email sent",
          description: "Check your inbox to confirm your account.",
        });

        resetForm();
        setMode("signin");
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        if (
          error.message.toLowerCase().includes("invalid login credentials") ||
          error.message.toLowerCase().includes("invalid credentials")
        ) {
          toast({
            title: "No account found",
            description: "Please sign up first.",
            variant: "destructive",
          });

          resetForm();
          setMode("signup");
        } else {
          setError(error.message);
        }
      } else {
        toast({
          title: "Welcome back!",
          description: "You are signed in.",
        });
        resetForm();
        navigate("/events");
      }
    }

    setLoading(false);
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setError(error.message);
    }
    setLoading(false);
  };

  const handleModeSwitch = (newMode: "signin" | "signup") => {
    setMode(newMode);
    resetForm();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-indigo-100 to-blue-100 px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-8">
        <h2 className="text-3xl font-bold text-center mb-6 text-indigo-700">
          {mode === "signin" ? "Welcome Back 👋" : "Create Your Account 🚀"}
        </h2>

        {/* Toggle */}
        <div className="flex justify-center mb-6 space-x-6">
          <button
            type="button"
            onClick={() => handleModeSwitch("signin")}
            className={`px-4 py-2 text-lg ${
              mode === "signin"
                ? "font-bold text-indigo-600 border-b-2 border-indigo-600"
                : "text-gray-500"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch("signup")}
            className={`px-4 py-2 text-lg ${
              mode === "signup"
                ? "font-bold text-indigo-600 border-b-2 border-indigo-600"
                : "text-gray-500"
            }`}
          >
            Sign Up
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5"
          autoComplete="off"
        >
          {mode === "signup" && (
            <div>
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                type="text"
                autoComplete="off"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
                required
              />
            </div>
          )}

          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
            {mode === "signup" && (
              <p className="text-xs text-gray-500 mt-1">
                Must be 8+ characters with at least 1 uppercase, 1 lowercase, 1
                number, and 1 special character.
              </p>
            )}
          </div>

          {mode === "signup" && (
            <div>
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
          )}

          {error && <div className="text-red-600 text-sm">{error}</div>}

          <Button
            type="submit"
            className="w-full py-3 text-lg font-semibold"
            disabled={loading}
          >
            {loading
              ? mode === "signin"
                ? "Signing in..."
                : "Signing up..."
              : mode === "signin"
              ? "Sign In"
              : "Sign Up"}
          </Button>
        </form>

        {/* Divider */}
        <div className="my-6 flex items-center justify-center">
          <span className="h-px w-1/3 bg-gray-300"></span>
          <span className="px-4 text-gray-500 text-sm">OR</span>
          <span className="h-px w-1/3 bg-gray-300"></span>
        </div>

        {/* Google Auth */}
        <Button
          onClick={handleGoogleSignIn}
          className="w-full flex items-center justify-center space-x-2 py-3 bg-white border border-gray-300 text-gray-700 hover:bg-gray-50"
          variant="outline"
        >
          <FcGoogle size={22} />
          <span>Continue with Google</span>
        </Button>
      </div>
    </div>
  );
};

export default AuthPage;
