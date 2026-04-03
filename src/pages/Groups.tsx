import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Plus, Trash2, Users, CheckSquare, UserPlus } from "lucide-react";
import { format } from "date-fns";

const Groups = () => {
  const queryClient = useQueryClient();
  const [openGroup, setOpenGroup] = useState(false);
  const [openTask, setOpenTask] = useState(false);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [creatorName, setCreatorName] = useState("");
  const [memberName, setMemberName] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskAssigned, setTaskAssigned] = useState("");
  const [taskDeadline, setTaskDeadline] = useState("");

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["groups"] });
    queryClient.invalidateQueries({ queryKey: ["group_members"] });
    queryClient.invalidateQueries({ queryKey: ["group_tasks"] });
  };

  const { data: groups = [] } = useQuery({
    queryKey: ["groups"],
    queryFn: async () => {
      const { data, error } = await supabase.from("groups").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: members = [] } = useQuery({
    queryKey: ["group_members"],
    queryFn: async () => {
      const { data, error } = await supabase.from("group_members").select("*");
      if (error) throw error;
      return data;
    },
  });

  const { data: groupTasks = [] } = useQuery({
    queryKey: ["group_tasks"],
    queryFn: async () => {
      const { data, error } = await supabase.from("group_tasks").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createGroup = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("groups").insert({
        name: groupName,
        description: groupDesc || null,
        creator_name: creatorName || "Anonyme",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateAll();
      setGroupName("");
      setGroupDesc("");
      setCreatorName("");
      setOpenGroup(false);
      toast.success("Groupe créé !");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteGroup = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("groups").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateAll();
      if (selectedGroupId) setSelectedGroupId(null);
      toast.success("Groupe supprimé !");
    },
  });

  const addMember = useMutation({
    mutationFn: async (groupId: string) => {
      const { error } = await supabase.from("group_members").insert({
        group_id: groupId,
        member_name: memberName,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateAll();
      setMemberName("");
      toast.success("Membre ajouté !");
    },
    onError: (e) => toast.error(e.message),
  });

  const addGroupTask = useMutation({
    mutationFn: async (groupId: string) => {
      const { error } = await supabase.from("group_tasks").insert({
        group_id: groupId,
        title: taskTitle,
        description: taskDesc || null,
        assigned_to: taskAssigned || null,
        deadline: taskDeadline ? new Date(taskDeadline).toISOString() : null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateAll();
      setTaskTitle("");
      setTaskDesc("");
      setTaskAssigned("");
      setTaskDeadline("");
      setOpenTask(false);
      toast.success("Tâche ajoutée !");
    },
    onError: (e) => toast.error(e.message),
  });

  const toggleTaskStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const newStatus = status === "done" ? "todo" : "done";
      const { error } = await supabase.from("group_tasks").update({ status: newStatus }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => invalidateAll(),
  });

  const deleteGroupTask = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("group_tasks").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateAll();
      toast.success("Tâche supprimée !");
    },
  });

  const selectedGroup = groups.find((g) => g.id === selectedGroupId);
  const selectedMembers = members.filter((m) => m.group_id === selectedGroupId);
  const selectedTasks = groupTasks.filter((t) => t.group_id === selectedGroupId);
  const doneCount = selectedTasks.filter((t) => t.status === "done").length;
  const progress = selectedTasks.length > 0 ? (doneCount / selectedTasks.length) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Projets de groupe</h1>
        <Dialog open={openGroup} onOpenChange={setOpenGroup}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" /> Nouveau groupe</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Créer un groupe</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => { e.preventDefault(); createGroup.mutate(); }} className="space-y-4">
              <div className="space-y-2">
                <Label>Votre nom</Label>
                <Input value={creatorName} onChange={(e) => setCreatorName(e.target.value)} placeholder="Votre nom" />
              </div>
              <div className="space-y-2">
                <Label>Nom du groupe</Label>
                <Input value={groupName} onChange={(e) => setGroupName(e.target.value)} required placeholder="ex. Projet PFE" />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea value={groupDesc} onChange={(e) => setGroupDesc(e.target.value)} placeholder="Description du projet..." />
              </div>
              <Button type="submit" className="w-full">Créer</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Groups list */}
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">Groupes</h2>
          {groups.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">Aucun groupe</p>
          ) : (
            groups.map((g) => {
              const gMembers = members.filter((m) => m.group_id === g.id);
              const gTasks = groupTasks.filter((t) => t.group_id === g.id);
              const gDone = gTasks.filter((t) => t.status === "done").length;
              return (
                <Card
                  key={g.id}
                  className={`cursor-pointer card-hover ${selectedGroupId === g.id ? "ring-2 ring-primary" : ""}`}
                  onClick={() => setSelectedGroupId(g.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-medium">{g.name}</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">Par {g.creator_name}</p>
                      </div>
                      <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); deleteGroup.mutate(g.id); }}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                    <div className="flex gap-3 mt-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {gMembers.length}</span>
                      <span className="flex items-center gap-1"><CheckSquare className="h-3 w-3" /> {gDone}/{gTasks.length}</span>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* Group detail */}
        <div className="md:col-span-2 space-y-4">
          {selectedGroup ? (
            <>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">{selectedGroup.name}</CardTitle>
                  {selectedGroup.description && <p className="text-sm text-muted-foreground">{selectedGroup.description}</p>}
                </CardHeader>
                <CardContent>
                  {selectedTasks.length > 0 && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Progression</span>
                        <span>{Math.round(progress)}%</span>
                      </div>
                      <Progress value={progress} className="h-2" />
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Members */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Users className="h-4 w-4" /> Membres ({selectedMembers.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {selectedMembers.map((m) => (
                      <Badge key={m.id} variant="secondary">{m.member_name}</Badge>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Nom du membre"
                      className="h-8 text-xs"
                      value={memberName}
                      onChange={(e) => setMemberName(e.target.value)}
                    />
                    <Button
                      size="sm"
                      className="h-8"
                      disabled={!memberName.trim()}
                      onClick={() => addMember.mutate(selectedGroupId!)}
                    >
                      <UserPlus className="h-3 w-3 mr-1" /> Ajouter
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Tasks */}
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <CheckSquare className="h-4 w-4" /> Tâches ({selectedTasks.length})
                    </CardTitle>
                    <Dialog open={openTask} onOpenChange={setOpenTask}>
                      <DialogTrigger asChild>
                        <Button size="sm" variant="outline"><Plus className="h-3 w-3 mr-1" /> Tâche</Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Nouvelle tâche de groupe</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={(e) => { e.preventDefault(); addGroupTask.mutate(selectedGroupId!); }} className="space-y-4">
                          <div className="space-y-2">
                            <Label>Titre</Label>
                            <Input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} required />
                          </div>
                          <div className="space-y-2">
                            <Label>Description</Label>
                            <Textarea value={taskDesc} onChange={(e) => setTaskDesc(e.target.value)} />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label>Assigné à</Label>
                              <Select value={taskAssigned} onValueChange={setTaskAssigned}>
                                <SelectTrigger><SelectValue placeholder="Choisir..." /></SelectTrigger>
                                <SelectContent>
                                  {selectedMembers.map((m) => (
                                    <SelectItem key={m.id} value={m.member_name}>{m.member_name}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label>Échéance</Label>
                              <Input type="datetime-local" value={taskDeadline} onChange={(e) => setTaskDeadline(e.target.value)} />
                            </div>
                          </div>
                          <Button type="submit" className="w-full">Ajouter</Button>
                        </form>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardHeader>
                <CardContent>
                  {selectedTasks.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-2">Aucune tâche</p>
                  ) : (
                    <div className="space-y-2">
                      {selectedTasks.map((t) => (
                        <div key={t.id} className="flex items-center gap-3 p-2 rounded-md hover:bg-muted/50">
                          <button
                            onClick={() => toggleTaskStatus.mutate({ id: t.id, status: t.status })}
                            className={`h-5 w-5 rounded border-2 flex items-center justify-center flex-shrink-0 ${
                              t.status === "done" ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground"
                            }`}
                          >
                            {t.status === "done" && <span className="text-xs">✓</span>}
                          </button>
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm font-medium ${t.status === "done" ? "line-through text-muted-foreground" : ""}`}>
                              {t.title}
                            </p>
                            <div className="flex gap-2 text-xs text-muted-foreground">
                              {t.assigned_to && <span>→ {t.assigned_to}</span>}
                              {t.deadline && <span>· {format(new Date(t.deadline), "d MMM")}</span>}
                            </div>
                          </div>
                          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => deleteGroupTask.mutate(t.id)}>
                            <Trash2 className="h-3 w-3 text-destructive" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          ) : (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              <p>Sélectionnez un groupe pour voir les détails</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Groups;
