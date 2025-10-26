import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeftRight, Calendar, ArrowRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { formatDistanceToNow } from "date-fns";
import type { TransferRequest, LoaRequest, User } from "@shared/schema";

type CombinedRequest = (TransferRequest | LoaRequest) & {
  requestType: "transfer" | "loa";
};

export default function Dashboard() {
  const { data: user } = useQuery<User>({
    queryKey: ["/api/auth/me"],
  });

  const { data: transferRequests = [] } = useQuery<TransferRequest[]>({
    queryKey: ["/api/transfer-requests"],
  });

  const { data: loaRequests = [] } = useQuery<LoaRequest[]>({
    queryKey: ["/api/loa-requests"],
  });

  // Combine and sort requests
  const recentRequests: CombinedRequest[] = [
    ...transferRequests.map((r) => ({ ...r, requestType: "transfer" as const })),
    ...loaRequests.map((r) => ({ ...r, requestType: "loa" as const })),
  ]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Approved":
        return "bg-accent text-accent-foreground";
      case "Rejected":
        return "bg-destructive text-destructive-foreground";
      default:
        return "bg-secondary text-secondary-foreground";
    }
  };

  if (!user) {
    return null;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div>
        <h1 className="text-3xl font-semibold mb-2">Welcome back, {user.robloxUsername}!</h1>
        <p className="text-muted-foreground">
          {user.rank} • {user.department} - {user.subDepartment}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="hover-elevate transition-all duration-200 cursor-pointer shadow-md hover:shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <ArrowLeftRight className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg">Request Transfer</CardTitle>
                  <CardDescription>Change department or sub-department</CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Link href="/transfer">
              <Button className="w-full gap-2" data-testid="button-request-transfer">
                Submit Transfer Request
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover-elevate transition-all duration-200 cursor-pointer shadow-md hover:shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-accent/10 flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <CardTitle className="text-lg">Request LOA</CardTitle>
                  <CardDescription>Submit a leave of absence request</CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Link href="/loa">
              <Button className="w-full gap-2" data-testid="button-request-loa">
                Submit LOA Request
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Recent Requests</CardTitle>
              <CardDescription>Your latest submissions and their status</CardDescription>
            </div>
            <Link href="/history">
              <Button variant="outline" size="sm" data-testid="link-view-all">
                View All
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {recentRequests.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No requests yet. Get started by submitting your first request!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentRequests.map((request) => (
                <div
                  key={request.id}
                  className="flex items-center justify-between p-4 rounded-lg border border-card-border hover-elevate transition-all"
                  data-testid={`request-${request.id}`}
                >
                  <div className="flex items-center gap-4 flex-1">
                    <div className={`w-1 h-12 rounded-full ${request.requestType === "transfer" ? "bg-primary" : "bg-accent"}`} />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium">
                          {request.requestType === "transfer" ? "Transfer Request" : "LOA Request"}
                        </span>
                        <Badge className={getStatusColor(request.status)}>
                          {request.status}
                        </Badge>
                      </div>
                      {request.requestType === "transfer" ? (
                        <p className="text-sm text-muted-foreground">
                          {(request as TransferRequest).currentDepartment} → {(request as TransferRequest).requestedDepartment}
                        </p>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          {new Date((request as LoaRequest).startDate).toLocaleDateString()} - {new Date((request as LoaRequest).endDate).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(request.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
