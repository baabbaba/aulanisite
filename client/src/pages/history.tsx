import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow, format } from "date-fns";
import type { TransferRequest, LoaRequest } from "@shared/schema";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export default function History() {
  const { data: transferRequests = [], isLoading: transferLoading } = useQuery<TransferRequest[]>({
    queryKey: ["/api/transfer-requests"],
  });

  const { data: loaRequests = [], isLoading: loaLoading } = useQuery<LoaRequest[]>({
    queryKey: ["/api/loa-requests"],
  });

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

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div>
        <h1 className="text-3xl font-semibold mb-2">Request History</h1>
        <p className="text-muted-foreground">
          View all your submitted transfer and LOA requests
        </p>
      </div>

      <Tabs defaultValue="all" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="all" data-testid="tab-all">All Requests</TabsTrigger>
          <TabsTrigger value="transfer" data-testid="tab-transfer">Transfers</TabsTrigger>
          <TabsTrigger value="loa" data-testid="tab-loa">LOA</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4 mt-6">
          {transferLoading || loaLoading ? (
            <Card>
              <CardContent className="py-8">
                <p className="text-center text-muted-foreground">Loading requests...</p>
              </CardContent>
            </Card>
          ) : transferRequests.length === 0 && loaRequests.length === 0 ? (
            <Card>
              <CardContent className="py-8">
                <p className="text-center text-muted-foreground">No requests found</p>
              </CardContent>
            </Card>
          ) : (
            <Accordion type="single" collapsible className="space-y-2">
              {[...transferRequests.map(r => ({ ...r, type: "transfer" })), ...loaRequests.map(r => ({ ...r, type: "loa" }))]
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                .map((request, index) => (
                  <AccordionItem
                    key={request.id}
                    value={request.id}
                    className="border border-card-border rounded-lg px-4 data-[state=open]:shadow-md transition-all"
                  >
                    <AccordionTrigger className="hover:no-underline" data-testid={`request-item-${request.id}`}>
                      <div className="flex items-center gap-4 flex-1 text-left">
                        <div className={`w-1 h-12 rounded-full ${request.type === "transfer" ? "bg-primary" : "bg-accent"}`} />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium">
                              {request.type === "transfer" ? "Transfer Request" : "LOA Request"}
                            </span>
                            <Badge className={getStatusColor(request.status)}>
                              {request.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Submitted {formatDistanceToNow(new Date(request.createdAt), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pb-4">
                      <div className="pt-4 border-t border-card-border space-y-3">
                        {request.type === "transfer" ? (
                          <>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <p className="text-xs text-muted-foreground mb-1">From</p>
                                <p className="font-medium">{(request as any).currentDepartment}</p>
                                <p className="text-sm text-muted-foreground">{(request as any).currentSubDepartment}</p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground mb-1">To</p>
                                <p className="font-medium">{(request as any).requestedDepartment}</p>
                                <p className="text-sm text-muted-foreground">{(request as any).requestedSubDepartment}</p>
                              </div>
                            </div>
                            {(request as any).reason && (
                              <div>
                                <p className="text-xs text-muted-foreground mb-1">Reason</p>
                                <p className="text-sm">{(request as any).reason}</p>
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <p className="text-xs text-muted-foreground mb-1">Start Date</p>
                                <p className="font-medium">{format(new Date((request as any).startDate), "PPP")}</p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground mb-1">End Date</p>
                                <p className="font-medium">{format(new Date((request as any).endDate), "PPP")}</p>
                              </div>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground mb-1">Reason</p>
                              <p className="text-sm">{(request as any).reason}</p>
                            </div>
                          </>
                        )}
                        {request.reviewedAt && (
                          <div className="pt-3 border-t border-card-border">
                            <p className="text-xs text-muted-foreground">
                              Reviewed {formatDistanceToNow(new Date(request.reviewedAt), { addSuffix: true })}
                            </p>
                          </div>
                        )}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
            </Accordion>
          )}
        </TabsContent>

        <TabsContent value="transfer" className="space-y-4 mt-6">
          {transferLoading ? (
            <Card>
              <CardContent className="py-8">
                <p className="text-center text-muted-foreground">Loading transfer requests...</p>
              </CardContent>
            </Card>
          ) : transferRequests.length === 0 ? (
            <Card>
              <CardContent className="py-8">
                <p className="text-center text-muted-foreground">No transfer requests found</p>
              </CardContent>
            </Card>
          ) : (
            <Accordion type="single" collapsible className="space-y-2">
              {transferRequests
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                .map((request) => (
                  <AccordionItem
                    key={request.id}
                    value={request.id}
                    className="border border-card-border rounded-lg px-4 data-[state=open]:shadow-md transition-all"
                  >
                    <AccordionTrigger className="hover:no-underline">
                      <div className="flex items-center gap-4 flex-1 text-left">
                        <div className="w-1 h-12 rounded-full bg-primary" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium">
                              {request.currentDepartment} → {request.requestedDepartment}
                            </span>
                            <Badge className={getStatusColor(request.status)}>
                              {request.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {formatDistanceToNow(new Date(request.createdAt), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pb-4">
                      <div className="pt-4 border-t border-card-border space-y-3">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">From</p>
                            <p className="font-medium">{request.currentDepartment}</p>
                            <p className="text-sm text-muted-foreground">{request.currentSubDepartment}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">To</p>
                            <p className="font-medium">{request.requestedDepartment}</p>
                            <p className="text-sm text-muted-foreground">{request.requestedSubDepartment}</p>
                          </div>
                        </div>
                        {request.reason && (
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">Reason</p>
                            <p className="text-sm">{request.reason}</p>
                          </div>
                        )}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
            </Accordion>
          )}
        </TabsContent>

        <TabsContent value="loa" className="space-y-4 mt-6">
          {loaLoading ? (
            <Card>
              <CardContent className="py-8">
                <p className="text-center text-muted-foreground">Loading LOA requests...</p>
              </CardContent>
            </Card>
          ) : loaRequests.length === 0 ? (
            <Card>
              <CardContent className="py-8">
                <p className="text-center text-muted-foreground">No LOA requests found</p>
              </CardContent>
            </Card>
          ) : (
            <Accordion type="single" collapsible className="space-y-2">
              {loaRequests
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                .map((request) => (
                  <AccordionItem
                    key={request.id}
                    value={request.id}
                    className="border border-card-border rounded-lg px-4 data-[state=open]:shadow-md transition-all"
                  >
                    <AccordionTrigger className="hover:no-underline">
                      <div className="flex items-center gap-4 flex-1 text-left">
                        <div className="w-1 h-12 rounded-full bg-accent" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium">
                              {format(new Date(request.startDate), "PP")} - {format(new Date(request.endDate), "PP")}
                            </span>
                            <Badge className={getStatusColor(request.status)}>
                              {request.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {formatDistanceToNow(new Date(request.createdAt), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pb-4">
                      <div className="pt-4 border-t border-card-border space-y-3">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">Start Date</p>
                            <p className="font-medium">{format(new Date(request.startDate), "PPP")}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">End Date</p>
                            <p className="font-medium">{format(new Date(request.endDate), "PPP")}</p>
                          </div>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Reason</p>
                          <p className="text-sm">{request.reason}</p>
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
            </Accordion>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
