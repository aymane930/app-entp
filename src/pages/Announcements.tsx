import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Trash2, MessageCircle, Send } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";

const Announcements = () => {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [replyAuthor, setReplyAuthor] = useState<Record<string, string>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: announcements = [], isLoading } = useQuery({
    queryKey: ["announcements"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("announcements")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: replies = [] } = useQuery({
    queryKey: ["announcement_replies"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("announcement_replies")
        .select("*")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const createAnnouncement = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("announcements").insert({
        title,
        content: content || null,
        author_name: authorName || "Anonyme",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
      setTitle("");
      setContent("");
      setAuthorName("");
      setOpen(false);
      toast.success("Annonce publiée !");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteAnnouncement = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("announcements").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
      toast.success("Annonce supprimée !");
    },
  });

  const addReply = useMutation({
    mutationFn: async (announcementId: string) => {
      const { error } = await supabase.from("announcement_replies").insert({
        announcement_id: announcementId,
        content: replyText[announcementId] || "",
        author_name: replyAuthor[announcementId] || "Anonyme",
      });
      if (error) throw error;
    },
    onSuccess: (_, announcementId) => {
      queryClient.invalidateQueries({ queryKey: ["announcement_replies"] });
      setReplyText((prev) => ({ ...prev, [announcementId]: "" }));
      setReplyAuthor((prev) => ({ ...prev, [announcementId]: "" }));
      toast.success("Réponse ajoutée !");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Annonces & Messages</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" /> Publier</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nouvelle annonce</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => { e.preventDefault(); createAnnouncement.mutate(); }} className="space-y-4">
              <div className="space-y-2">
                <Label>Votre nom</Label>
                <Input value={authorName} onChange={(e) => setAuthorName(e.target.value)} placeholder="Professeur Dupont" />
              </div>
              <div className="space-y-2">
                <Label>Titre</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Sujet de l'annonce" />
              </div>
              <div className="space-y-2">
                <Label>Message</Label>
                <Textarea value={content} onChange={(e) => setContent(e.target.value)} rows={4} placeholder="Détails de l'annonce..." />
              </div>
              <Button type="submit" className="w-full">Publier</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Chargement...</p>
      ) : announcements.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">Aucune annonce pour le moment.</p>
      ) : (
        <div className="grid gap-4">
          {announcements.map((ann) => {
            const annReplies = replies.filter((r) => r.announcement_id === ann.id);
            const isExpanded = expandedId === ann.id;
            return (
              <Card key={ann.id} className="card-hover">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-base">{ann.title}</CardTitle>
                      <p className="text-xs text-muted-foreground mt-1">
                        Par <span className="font-medium">{ann.author_name}</span> · {formatDistanceToNow(new Date(ann.created_at), { addSuffix: true, locale: fr })}
                      </p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => deleteAnnouncement.mutate(ann.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {ann.content && <p className="text-sm">{ann.content}</p>}
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs"
                    onClick={() => setExpandedId(isExpanded ? null : ann.id)}
                  >
                    <MessageCircle className="h-3 w-3 mr-1" />
                    {annReplies.length} réponse{annReplies.length !== 1 ? "s" : ""}
                  </Button>

                  {isExpanded && (
                    <div className="space-y-3 pl-4 border-l-2 border-border">
                      {annReplies.map((reply) => (
                        <div key={reply.id} className="text-sm">
                          <span className="font-medium">{reply.author_name}</span>
                          <span className="text-muted-foreground text-xs ml-2">
                            {formatDistanceToNow(new Date(reply.created_at), { addSuffix: true, locale: fr })}
                          </span>
                          <p className="mt-0.5">{reply.content}</p>
                        </div>
                      ))}
                      <div className="flex gap-2">
                        <Input
                          placeholder="Votre nom"
                          className="w-28 h-8 text-xs"
                          value={replyAuthor[ann.id] || ""}
                          onChange={(e) => setReplyAuthor((prev) => ({ ...prev, [ann.id]: e.target.value }))}
                        />
                        <Input
                          placeholder="Votre réponse..."
                          className="flex-1 h-8 text-xs"
                          value={replyText[ann.id] || ""}
                          onChange={(e) => setReplyText((prev) => ({ ...prev, [ann.id]: e.target.value }))}
                        />
                        <Button
                          size="sm"
                          className="h-8"
                          disabled={!replyText[ann.id]?.trim()}
                          onClick={() => addReply.mutate(ann.id)}
                        >
                          <Send className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Announcements;
