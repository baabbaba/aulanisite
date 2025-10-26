import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatDistanceToNow, format } from "date-fns";
import type { TransferRequest, LoaRequest, User } from "@shared/schema";
import { DEPARTMENTS } from "@shared/schema";
import { Check, X, Filter } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLocation } from "wouter";

export default function Admin() {
  const { toast } = useToast();
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterDepartment, setFilterDepartment] = useState<string>("all");
  const [selectedRequest, setSelectedRequest] = useState<any | null>(null);
  const [actionType, setActionType] = useState<"approve" | "reject" | null>(null);

  const { data: user } = useQuery<User>({
    queryKey: ["/api/auth/me"],
  });

  const { data: allTransferRequests = [] } = useQuery<TransferRequest[]>({
    queryKey: ["/api/admin/transfer-requests"],
  });

  const { data: allLoaRequests = [] } = useQuery<LoaRequest[]>({
    queryKey: ["/api/admin/loa-requests"],
  });

  const updateTransferMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await apiRequest("PATCH", `/api/admin/transfer-requests/${id}`, { status });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/transfer-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      toast({
        title: "Request updated",
        description: `Transfer request has been ${actionType}d`,
      });
      setSelectedRequest(null);
      setActionType(null);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update request",
        variant: "destructive",
      });
    },
  });

  const updateLoaMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await apiRequest("PATCH", `/api/admin/loa-requests/${id}`, { status });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/loa-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      toast({
        title: "Request updated",
        description: `LOA request has been ${actionType}d`,
      });
      setSelectedRequest(null);
      setActionType(null);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update request",
        variant: "destructive",
      });
    },
  });

  // Redirect non-Board+ users
  const [, setLocation] = useLocation();
  
  if (user && !["Board of Directors", "Executive Board"].includes(user.rank)) {
    setLocation("/dashboard");
    return null;
  }

  // Check if user has Board of Directors+ permission
  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  const filterRequests = (requests: any[]) => {
    return requests.filter((req) => {
      const statusMatch = filterStatus === "all" || req.status === filterStatus;
      const deptMatch =
        filterDepartment === "all" ||
        (req.currentDepartment === filterDepartment ||
          req.requestedDepartment === filterDepartment);
      return statusMatch && deptMatch;
    });
  };

  const filteredTransferRequests = filterRequests(allTransferRequests);
  const filteredLoaRequests = filterRequests(allLoaRequests);

  const pendingTransferCount = allTransferRequests.filter((r) => r.status === "Pending").length;
  const pendingLoaCount = allLoaRequests.filter((r) => r.status === "Pending").length;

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

  const handleAction = (request: any, type: "approve" | "reject", requestType: "transfer" | "loa") => {
    setSelectedRequest({ ...request, requestType });
    setActionType(type);
  };

  const confirmAction = () => {
    if (!selectedRequest || !actionType) return;

    const status = actionType === "approve" ? "Approved" : "Rejected";
    
    if (selectedRequest.requestType === "transfer") {
      updateTransferMutation.mutate({ id: selectedRequest.id, status });
    } else {
      updateLoaMutation.mutate({ id: selectedRequest.id, status });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div>
        <h1 className="text-3xl font-semibold mb-2">Admin Panel</h1>
        <p className="text-muted-foreground">
          Review and manage staff requests (Board of Directors+ only)
        </p>
      </div>

      <div className="flex flex-wrap gap-4 items-center p-4 bg-card rounded-lg border border-card-border">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">Filters:</span>
        </div>
        
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40" data-testid="filter-status">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="Pending">Pending</SelectItem>
            <SelectItem value="Approved">Approved</SelectItem>
            <SelectItem value="Rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterDepartment} onValueChange={setFilterDepartment}>
          <SelectTrigger className="w-56" data-testid="filter-department">
            <SelectValue placeholder="Department" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            {DEPARTMENTS.map((dept) => (
              <SelectItem key={dept} value={dept}>
                {dept}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {(filterStatus !== "all" || filterDepartment !== "all") && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setFilterStatus("all");
              setFilterDepartment("all");
            }}
            data-testid="button-clear-filters"
          >
            Clear Filters
          </Button>
        )}
      </div>

      <Tabs defaultValue="transfer" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="transfer" className="relative" data-testid="tab-transfers">
            Transfer Requests
            {pendingTransferCount > 0 && (
              <Badge className="ml-2 bg-primary text-primary-foreground">{pendingTransferCount}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="loa" className="relative" data-testid="tab-loa">
            LOA Requests
            {pendingLoaCount > 0 && (
              <Badge className="ml-2 bg-primary text-primary-foreground">{pendingLoaCount}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="transfer" className="space-y-4 mt-6">
          {filteredTransferRequests.length === 0 ? (
            <Card>
              <CardContent className="py-8">
                <p className="text-center text-muted-foreground">No transfer requests found</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredTransferRequests
                .sort((a, b) => {
                  if (a.status === "Pending" && b.status !== "Pending") return -1;
                  if (a.status !== "Pending" && b.status === "Pending") return 1;
                  return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                })
                .map((request) => (
                  <Card key={request.id} className="hover-elevate transition-all" data-testid={`transfer-request-${request.id}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div className="w-1 h-full min-h-20 rounded-full bg-primary" />
                        <div className="flex-1 space-y-3">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h3 className="font-semibold">Transfer Request</h3>
                                <Badge className={getStatusColor(request.status)}>
                                  {request.status}
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground">
                                Submitted {formatDistanceToNow(new Date(request.createdAt), { addSuffix: true })}
                              </p>
                            </div>
                            {request.status === "Pending" && (
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="default"
                                  onClick={() => handleAction(request, "approve", "transfer")}
                                  data-testid={`button-approve-${request.id}`}
                                >
                                  <Check className="w-4 h-4 mr-1" />
                                  Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => handleAction(request, "reject", "transfer")}
                                  data-testid={`button-reject-${request.id}`}
                                >
                                  <X className="w-4 h-4 mr-1" />
                                  Reject
                                </Button>
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-4 p-3 bg-muted rounded-lg">
                            <div>
                              <p className="text-xs text-muted-foreground mb-1">From</p>
                              <p className="font-medium text-sm">{request.currentDepartment}</p>
                              <p className="text-xs text-muted-foreground">{request.currentSubDepartment}</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground mb-1">To</p>
                              <p className="font-medium text-sm">{request.requestedDepartment}</p>
                              <p className="text-xs text-muted-foreground">{request.requestedSubDepartment}</p>
                            </div>
                          </div>

                          {request.reason && (
                            <div className="p-3 bg-muted rounded-lg">
                              <p className="text-xs text-muted-foreground mb-1">Reason</p>
                              <p className="text-sm">{request.reason}</p>
                            </div>
                          )}

                          {request.reviewedAt && (
                            <p className="text-xs text-muted-foreground">
                              Reviewed {formatDistanceToNow(new Date(request.reviewedAt), { addSuffix: true })}
                            </p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="loa" className="space-y-4 mt-6">
          {filteredLoaRequests.length === 0 ? (
            <Card>
              <CardContent className="py-8">
                <p className="text-center text-muted-foreground">No LOA requests found</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredLoaRequests
                .sort((a, b) => {
                  if (a.status === "Pending" && b.status !== "Pending") return -1;
                  if (a.status !== "Pending" && b.status === "Pending") return 1;
                  return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                })
                .map((request) => (
                  <Card key={request.id} className="hover-elevate transition-all" data-testid={`loa-request-${request.id}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div className="w-1 h-full min-h-20 rounded-full bg-accent" />
                        <div className="flex-1 space-y-3">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h3 className="font-semibold">LOA Request</h3>
                                <Badge className={getStatusColor(request.status)}>
                                  {request.status}
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground">
                                Submitted {formatDistanceToNow(new Date(request.createdAt), { addSuffix: true })}
                              </p>
                            </div>
                            {request.status === "Pending" && (
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="default"
                                  onClick={() => handleAction(request, "approve", "loa")}
                                  data-testid={`button-approve-${request.id}`}
                                >
                                  <Check className="w-4 h-4 mr-1" />
                                  Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => handleAction(request, "reject", "loa")}
                                  data-testid={`button-reject-${request.id}`}
                                >
                                  <X className="w-4 h-4 mr-1" />
                                  Reject
                                </Button>
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-4 p-3 bg-muted rounded-lg">
                            <div>
                              <p className="text-xs text-muted-foreground mb-1">Start Date</p>
                              <p className="font-medium text-sm">{format(new Date(request.startDate), "PPP")}</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground mb-1">End Date</p>
                              <p className="font-medium text-sm">{format(new Date(request.endDate), "PPP")}</p>
                            </div>
                          </div>

                          <div className="p-3 bg-muted rounded-lg">
                            <p className="text-xs text-muted-foreground mb-1">Reason</p>
                            <p className="text-sm">{request.reason}</p>
                          </div>

                          {request.reviewedAt && (
                            <p className="text-xs text-muted-foreground">
                              Reviewed {formatDistanceToNow(new Date(request.reviewedAt), { addSuffix: true })}
                            </p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={!!selectedRequest && !!actionType} onOpenChange={() => { setSelectedRequest(null); setActionType(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === "approve" ? "Approve" : "Reject"} Request
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to {actionType} this {selectedRequest?.requestType} request?
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => { setSelectedRequest(null); setActionType(null); }}
              data-testid="button-cancel-action"
            >
              Cancel
            </Button>
            <Button
              variant={actionType === "approve" ? "default" : "destructive"}
              onClick={confirmAction}
              disabled={updateTransferMutation.isPending || updateLoaMutation.isPending}
              data-testid="button-confirm-action"
            >
              {actionType === "approve" ? "Approve" : "Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
