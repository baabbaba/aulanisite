import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Loader2, Copy, Check } from "lucide-react";
import { useLocation } from "wouter";

type VerificationStep = "username" | "verify";

export default function Login() {
  const [step, setStep] = useState<VerificationStep>("username");
  const [username, setUsername] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [expiresAt, setExpiresAt] = useState<Date | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const generateCodeMutation = useMutation({
    mutationFn: async (username: string) => {
      const res = await apiRequest("POST", "/api/auth/generate-code", { username });
      return await res.json();
    },
    onSuccess: (data: any) => {
      setVerificationCode(data.code);
      setExpiresAt(new Date(data.expiresAt));
      setStep("verify");
      toast({
        title: "Verification code generated",
        description: "Add this code to your Roblox About Me section",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to generate verification code",
        variant: "destructive",
      });
    },
  });

  const verifyMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/auth/verify", { username });
      return await res.json();
    },
    onSuccess: async () => {
      toast({
        title: "Verification successful",
        description: "Welcome to the staff portal!",
      });
      // Wait for session to be established
      await new Promise(resolve => setTimeout(resolve, 300));
      // Invalidate and refetch the user query
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      await queryClient.refetchQueries({ queryKey: ["/api/auth/me"] });
      // Navigate to dashboard
      setLocation("/dashboard");
    },
    onError: (error: any) => {
      toast({
        title: "Verification failed",
        description: error.message || "Please ensure the code is in your About Me section and you have Supervisor+ rank",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (!expiresAt) return;

    const interval = setInterval(() => {
      const now = new Date();
      const diff = expiresAt.getTime() - now.getTime();

      if (diff <= 0) {
        setTimeRemaining("Expired");
        clearInterval(interval);
      } else {
        const minutes = Math.floor(diff / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);
        setTimeRemaining(`${minutes}:${seconds.toString().padStart(2, "0")}`);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt]);

  const handleCopy = () => {
    navigator.clipboard.writeText(verificationCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({
      title: "Copied!",
      description: "Verification code copied to clipboard",
    });
  };

  const handleRegenerate = () => {
    setStep("username");
    setVerificationCode("");
    setExpiresAt(null);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background via-background to-muted">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="space-y-1">
          <div className="flex items-center justify-center mb-4">
            <div className="w-16 h-16 bg-primary rounded-xl flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-2xl">R</span>
            </div>
          </div>
          <CardTitle className="text-2xl text-center">Roblox Staff Portal</CardTitle>
          <CardDescription className="text-center">
            {step === "username"
              ? "Enter your Roblox username to begin verification"
              : "Add the code to your Roblox About Me section"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step === "username" ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username">Roblox Username</Label>
                <Input
                  id="username"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && username && generateCodeMutation.mutate(username)}
                  data-testid="input-username"
                />
              </div>
              <div className="bg-muted rounded-lg p-4 space-y-2">
                <h4 className="font-medium text-sm">Requirements:</h4>
                <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                  <li>Must be Supervisor+ rank in group 10260222</li>
                  <li>Must have access to your Roblox account</li>
                  <li>Code expires after 10 minutes</li>
                </ul>
              </div>
              <Button
                className="w-full"
                onClick={() => generateCodeMutation.mutate(username)}
                disabled={!username || generateCodeMutation.isPending}
                data-testid="button-generate-code"
              >
                {generateCodeMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Generate Verification Code
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Step 1: Copy the code</Label>
                <div className="flex gap-2">
                  <Input
                    value={verificationCode}
                    readOnly
                    className="font-mono text-lg"
                    data-testid="input-verification-code"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleCopy}
                    data-testid="button-copy-code"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              <div className="bg-muted rounded-lg p-4 space-y-2">
                <h4 className="font-medium text-sm">Step 2: Update your Roblox profile</h4>
                <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                  <li>Go to Roblox.com and log in as <strong className="text-foreground">{username}</strong></li>
                  <li>Navigate to your profile and click "Edit Profile"</li>
                  <li>Paste the code anywhere in your "About" section</li>
                  <li>Save your profile and return here</li>
                </ol>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Time remaining:</span>
                <span className={`font-mono font-semibold ${timeRemaining === "Expired" ? "text-destructive" : "text-accent"}`}>
                  {timeRemaining}
                </span>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={handleRegenerate}
                  className="flex-1"
                  data-testid="button-regenerate"
                >
                  Regenerate
                </Button>
                <Button
                  onClick={() => verifyMutation.mutate()}
                  disabled={verifyMutation.isPending || timeRemaining === "Expired"}
                  className="flex-1"
                  data-testid="button-verify"
                >
                  {verifyMutation.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Verify & Login
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
