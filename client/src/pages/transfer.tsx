import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertTransferRequestSchema, DEPARTMENTS, SUB_DEPARTMENTS, type User } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { z } from "zod";
import { Loader2, ArrowRight } from "lucide-react";
import { useLocation } from "wouter";
import { useState } from "react";

const formSchema = insertTransferRequestSchema.extend({
  currentDepartment: z.string(),
  currentSubDepartment: z.string(),
  requestedDepartment: z.string().min(1, "Please select a department"),
  requestedSubDepartment: z.string().min(1, "Please select a sub-department"),
  userId: z.string(),
});

export default function Transfer() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [selectedDepartment, setSelectedDepartment] = useState<string>("");

  const { data: user } = useQuery<User>({
    queryKey: ["/api/auth/me"],
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      userId: user?.id || "",
      currentDepartment: user?.department || "",
      currentSubDepartment: user?.subDepartment || "",
      requestedDepartment: "",
      requestedSubDepartment: "",
      reason: "",
      status: "Pending",
    },
  });

  const createTransferMutation = useMutation({
    mutationFn: async (data: z.infer<typeof formSchema>) => {
      const res = await apiRequest("POST", "/api/transfer-requests", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transfer-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      toast({
        title: "Transfer request submitted",
        description: "Your request will be reviewed by a supervisor",
      });
      setLocation("/history");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit transfer request",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    createTransferMutation.mutate(data);
  };

  if (!user) return null;

  const availableSubDepartments = selectedDepartment
    ? SUB_DEPARTMENTS[selectedDepartment as keyof typeof SUB_DEPARTMENTS] || []
    : [];

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-300">
      <div>
        <h1 className="text-3xl font-semibold mb-2">Request Transfer</h1>
        <p className="text-muted-foreground">
          Submit a request to change your department or sub-department
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Transfer Request Form</CardTitle>
          <CardDescription>
            Fill out the form below to request a department or sub-department transfer
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Current Department</Label>
                  <div className="h-12 px-3 py-2 rounded-lg border border-input bg-muted flex items-center text-sm">
                    {user.department}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Current Sub-Department</Label>
                  <div className="h-12 px-3 py-2 rounded-lg border border-input bg-muted flex items-center text-sm">
                    {user.subDepartment}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center py-2">
                <ArrowRight className="w-6 h-6 text-muted-foreground" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="requestedDepartment"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Requested Department</FormLabel>
                      <Select
                        onValueChange={(value) => {
                          field.onChange(value);
                          setSelectedDepartment(value);
                          form.setValue("requestedSubDepartment", "");
                        }}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-requested-department">
                            <SelectValue placeholder="Select department" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {DEPARTMENTS.map((dept) => (
                            <SelectItem key={dept} value={dept}>
                              {dept}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="requestedSubDepartment"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Requested Sub-Department</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={!selectedDepartment}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-requested-subdepartment">
                            <SelectValue placeholder="Select sub-department" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {availableSubDepartments.map((subdept) => (
                            <SelectItem key={subdept} value={subdept}>
                              {subdept}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="reason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reason (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Explain why you'd like to transfer..."
                        className="min-h-24 resize-none"
                        {...field}
                        data-testid="input-reason"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setLocation("/dashboard")}
                  className="flex-1"
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createTransferMutation.isPending}
                  className="flex-1"
                  data-testid="button-submit"
                >
                  {createTransferMutation.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Submit Request
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
